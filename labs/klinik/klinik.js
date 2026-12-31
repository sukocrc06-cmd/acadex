/* ==========================================================================
   ACADEX KLİNİK · ortak sahne motoru (labs/klinik/klinik.js), 31.10.2026
   MedLab vakalarını animasyonlu bir odada oynatır: hasta + mentor (doktor / diyetisyen),
   seçmeli diyalogla anamnez, ölçüm ve muayene, klinik karar, ardından lab'ın kendi
   formuna devir (reçete, 3B modelde yapı bulma …). Puanlama saf fonksiyon: puanla().

   Odalar (SVG/CSS çizim): poliklinik, ameliyathane, acil (acil + yoğun bakım + servis),
   diyet (diyet polikliniği), odyo (odyometri kabini), dkt (terapi odası), fizyo (fizyoterapi salonu).
   Hareket azaltma tercihinde tüm animasyonlar durur. Senaryolar: senaryo-*.js (AXKLINIK.ekle).

   Senaryo biçimi:
     { id, lab, oda, odaAd, baslik, hasta:{ad, hitap, yas, cins:'K'|'E', gorunum:'cocuk'|'genc'|'yetiskin'|'yasli',
       sac, kiyafet, poz:'otur'|'yat', ifade:'normal'|'agri'|'uzgun'|'uyku', gozluk, gebe},
       refakat?:{ad, cins, gorunum, kiyafet, sac}, mentor:{ad, unvan, cins}, vital?:{nabiz, ta, spo2, ates},
       adimlar:[ {tip:'konus', kim:'hasta'|'mentor'|'refakat'|'anlatici', metin},
                 {tip:'sor', baslik, hak, yonerge, secenek:[{id, t, cevap, kim?, not?, puan, geri?}]},
                 {tip:'eylem', baslik, yonerge, secenek:[{id, t, sonuc, anim?, deger?, puan, geri?, vital?}]},
                 {tip:'karar', baslik, soru, secenek:[{t, dogru, geri}]},
                 {tip:'devir', metin, dugme, hedef} ] }
   ========================================================================== */
(function (root, factory) {
  var K = factory();
  if (typeof module === 'object' && module.exports) module.exports = K; else root.AXKLINIK = K;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* =========================== puanlama (DOM'suz) =========================== */
  var GENEL = {
    iyi: 'Yerinde bir soru; bu bilgi kararını doğrudan etkiliyor.',
    bos: 'Bu bilgi bu vakada kararını değiştirmez; görüşme süresi kısıtlı, önceliği belirle.',
    kotu: 'Yargılayıcı ya da yönlendirici soru hastayı savunmaya iter. Açık uçlu ve tarafsız sor.'
  };
  /* sec: {adimIndex: [seçilen id'ler] | seçilen karar indeksi} */
  var puanla = function (sen, sec) {
    var rows = [], got = 0, max = 0;
    (sen.adimlar || []).forEach(function (a, i) {
      var s = sec && sec[i];
      if (a.tip === 'sor' || a.tip === 'eylem') {
        var pos = a.secenek.map(function (o) { return o.puan || 0; }).filter(function (p) { return p > 0; }).sort(function (x, y) { return y - x; });
        var m = (a.hak ? pos.slice(0, a.hak) : pos).reduce(function (x, y) { return x + y; }, 0);
        var ids = Array.isArray(s) ? s : [], g = 0, kacan = [];
        a.secenek.forEach(function (o) { if (ids.indexOf(o.id) >= 0) g += o.puan || 0; });
        a.secenek.forEach(function (o) { if ((o.puan || 0) >= 2 && ids.indexOf(o.id) < 0) kacan.push(o.t); });
        g = Math.max(0, Math.min(g, m));
        rows.push({ t: a.baslik || (a.tip === 'sor' ? 'Anamnez' : 'Muayene'), got: g, max: m, ok: m ? g / m >= 0.75 : true, kacan: kacan });
        got += g; max += m;
      } else if (a.tip === 'karar') {
        var d = a.secenek[s], ok = !!(d && d.dogru);
        rows.push({ t: a.baslik || 'Klinik karar', got: ok ? 3 : 0, max: 3, ok: ok, kacan: ok ? [] : a.secenek.filter(function (o) { return o.dogru; }).map(function (o) { return o.t; }) });
        got += ok ? 3 : 0; max += 3;
      }
    });
    return { puan: max ? Math.round(got / max * 100) : 0, rows: rows };
  };
  /* senaryo şeması denetimi (testler ve geliştirme için) */
  var denetle = function (sen) {
    var e = [], ODA = ['poliklinik', 'ameliyathane', 'acil', 'diyet', 'odyo', 'dkt', 'fizyo', 'eczane', 'servis'];
    if (!sen.id) e.push('id yok');
    if (ODA.indexOf(sen.oda) < 0) e.push(sen.id + ': oda geçersiz ' + sen.oda);
    if (!sen.hasta || !sen.hasta.ad || !sen.mentor) e.push(sen.id + ': hasta/mentor eksik');
    var tipler = (sen.adimlar || []).map(function (a) { return a.tip; });
    if (tipler.indexOf('sor') < 0) e.push(sen.id + ': anamnez adımı yok');
    if (tipler[tipler.length - 1] !== 'devir') e.push(sen.id + ': son adım devir olmalı');
    (sen.adimlar || []).forEach(function (a, i) {
      if (a.tip === 'sor' || a.tip === 'eylem') {
        var ids = {};
        a.secenek.forEach(function (o) { if (!o.id || ids[o.id]) e.push(sen.id + ' #' + i + ': yinelenen/eksik id ' + o.id); ids[o.id] = 1; if (a.tip === 'sor' && !o.cevap) e.push(sen.id + ' #' + i + ': cevap yok ' + o.id); if (a.tip === 'eylem' && !o.sonuc) e.push(sen.id + ' #' + i + ': sonuç yok ' + o.id); });
        if (!a.secenek.some(function (o) { return (o.puan || 0) > 0; })) e.push(sen.id + ' #' + i + ': puanlı seçenek yok');
        if (a.hak && a.hak > a.secenek.length) e.push(sen.id + ' #' + i + ': hak > seçenek');
      }
      if (a.tip === 'karar' && a.secenek.filter(function (o) { return o.dogru; }).length !== 1) e.push(sen.id + ' #' + i + ': tek doğru olmalı');
    });
    return e;
  };

  var SEN = {};
  var ekle = function (list) { (list || []).forEach(function (s) { SEN[s.id] = s; }); };
  var api = { puanla: puanla, denetle: denetle, ekle: ekle, SEN: SEN, GENEL: GENEL };
  if (typeof document === 'undefined') return api;

  /* =========================== tarayıcı: sahne =========================== */
  var D = document, W = window;
  var RM = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var X = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  var CSS = [
    '.axk{position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;background:#0F1A33;color:#0D1838;font-family:"Instrument Sans",system-ui,sans-serif;animation:axk-in .35s ease both}',
    '@keyframes axk-in{from{opacity:0}}',
    '.axk *{box-sizing:border-box}',
    '.axk-top{display:flex;align-items:center;gap:12px;padding:10px 16px;background:#16233F;color:#F3EFE6}',
    '.axk-top .t{min-width:0}',
    '.axk-top b{display:block;font-family:"Bricolage Grotesque",system-ui,sans-serif;font-size:17px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.axk-top small{display:block;font-size:12.5px;color:#BFC9DD}',
    '.axk-steps{display:flex;gap:4px;margin-left:auto;flex-wrap:wrap;justify-content:flex-end}',
    '.axk-steps span{padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;background:rgba(255,255,255,.08);color:#C9D2E4;white-space:nowrap}',
    '.axk-steps span.on{background:#F3EFE6;color:#0D1838}.axk-steps span.done{background:rgba(94,170,120,.25);color:#BFEACB}',
    '.axk-x,.axk-nb{flex:none;min-width:40px;min-height:40px;border:0;border-radius:10px;background:rgba(255,255,255,.1);color:#fff;font-size:15px;font-weight:700;cursor:pointer;padding:0 12px}',
    '.axk-x{font-size:22px;padding:0}',
    '.axk-x:hover,.axk-nb:hover{background:rgba(255,255,255,.18)}',
    '.axk-body{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 300px}',
    '.axk-stage{position:relative;min-height:0;display:flex;flex-direction:column;background:#E9E2D4}',
    '.axk-scene{flex:1;min-height:200px;position:relative;overflow:hidden;background:linear-gradient(180deg,#E3DCCD 0 76%,#BFAF93 76% 100%)}',
    '.axk-scene svg.room{position:absolute;inset:0;width:100%;height:100%}',
    '.axk-panel{flex:none;max-height:46%;overflow-y:auto;padding:12px 18px 16px;background:#FFFDF8;border-top:3px solid #0D1838;box-shadow:0 -18px 30px -24px rgba(0,0,0,.6)}',
    '.axk-say{display:flex;gap:12px;align-items:flex-start;min-height:54px}',
    '.axk-say .who{flex:none;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:800;letter-spacing:.02em;background:#0D1838;color:#fff;margin-top:2px;white-space:nowrap}',
    '.axk-say .who.hasta{background:#C8573A}.axk-say .who.mentor{background:#2F6BFF}.axk-say .who.refakat{background:#7A4FA8}.axk-say .who.sen{background:#2E8E5B}.axk-say .who.anlatici{background:#6A7593}',
    '.axk-say p{margin:0;font-size:16.5px;line-height:1.55;flex:1}',
    '.axk-say p .cur{display:inline-block;width:8px;height:1.05em;background:#0D1838;vertical-align:-2px;margin-left:2px;animation:axk-blink .8s steps(2) infinite}',
    '@keyframes axk-blink{50%{opacity:0}}',
    '.axk-h{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:12px 0 6px}',
    '.axk-h b{font-family:"Bricolage Grotesque",system-ui,sans-serif;font-size:16px}',
    '.axk-h small{color:#6A7593;font-size:13px}',
    '.axk-ch{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px}',
    '.axk-ch button{position:relative;text-align:left;min-height:48px;padding:10px 12px;border:1.5px solid #CFC6B5;border-radius:12px;background:#fff;font:inherit;font-size:14.5px;font-weight:600;color:#0D1838;cursor:pointer;transition:transform .15s,border-color .15s,background .15s}',
    '.axk-ch button:hover:not(:disabled){border-color:#0D1838;transform:translateY(-1px)}',
    '.axk-ch button:disabled{cursor:default;opacity:.55}',
    '.axk-ch button.used{opacity:1;background:#F1EDE4;border-style:dashed}',
    '.axk-ch button.used::after{content:"✓";position:absolute;right:10px;top:9px;color:#2E8E5B;font-weight:800}',
    '.axk-ch button.ok{border-color:#2E8E5B;background:#E3F4EA}.axk-ch button.no{border-color:#C9483B;background:#FBE9E6}',
    '.axk-row{display:flex;gap:8px;align-items:center;justify-content:flex-end;flex-wrap:wrap;margin-top:10px}',
    '.axk-btn{min-height:42px;padding:0 18px;border:1.5px solid #0D1838;border-radius:999px;background:#fff;color:#0D1838;font:inherit;font-weight:700;font-size:14.5px;cursor:pointer}',
    '.axk-btn.pri{background:#0D1838;color:#fff}.axk-btn.pri:hover{background:#1A2A5C}',
    '.axk-fb{margin:10px 0 0;padding:10px 12px;border-radius:10px;font-size:14.5px;line-height:1.5;background:#EEF3FF;border-left:4px solid #2F6BFF}',
    '.axk-fb.ok{background:#E3F4EA;border-color:#2E8E5B}.axk-fb.no{background:#FBE9E6;border-color:#C9483B}',
    '.axk-side{min-height:0;overflow-y:auto;padding:14px;background:#F6F1E6;border-left:1px solid #DCD2BE}',
    '.axk-side h3{margin:0 0 2px;font-family:"Bricolage Grotesque",system-ui,sans-serif;font-size:16px}',
    '.axk-side .k{font-family:"JetBrains Mono",monospace;font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:#6A7593}',
    '.axk-side ul{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:6px}',
    '.axk-side li{padding:8px 10px;border-radius:8px;background:#fff;font-size:13.5px;line-height:1.45;border:1px solid #E8DFCC;animation:axk-pop .3s ease both}',
    '.axk-side li b{display:block;font-size:11.5px;color:#6A7593;font-weight:700;text-transform:uppercase;letter-spacing:.04em}',
    '@keyframes axk-pop{from{opacity:0;transform:translateY(6px)}}',
    '.axk-side .empty{color:#6A7593;font-size:13.5px}',
    '.axk-karne{margin-top:4px;padding:12px 14px;border-radius:10px;background:#fff;border:1px solid #E1D8C4}',
    '.axk-karne .p{font-family:"Bricolage Grotesque",system-ui,sans-serif;font-size:30px;font-weight:800}',
    '.axk-karne li{margin:4px 0;font-size:14px}',
    '.axk-karne small{color:#6A7593}',
    /* sahne hareketleri */
    '.axk .blink{animation:axk-eye 4.6s infinite;transform-box:fill-box;transform-origin:center}',
    '@keyframes axk-eye{0%,93%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}',
    '.axk .breath{animation:axk-br 3.6s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%}',
    '@keyframes axk-br{50%{transform:scaleY(1.015)}}',
    '.axk .talk .mouth{animation:axk-talk .22s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:center}',
    '.axk .bebek{transition:transform .35s ease}',
    '.axk .bas{animation:axk-bas 7s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 92%}',
    '@keyframes axk-bas{30%{transform:rotate(-1.4deg)}70%{transform:rotate(1.2deg)}}',
    '.axk .talk .bas{animation-duration:2.4s}',
    '.axk .dinle .bas{animation:none;transform:rotate(-5deg);transition:transform .4s ease}',
    '@keyframes axk-talk{to{transform:scaleY(.25)}}',
    '.axk .glow{animation:axk-glow 1.2s ease-in-out 3}',
    '@keyframes axk-glow{50%{filter:drop-shadow(0 0 12px #FFD45A) brightness(1.08)}}',
    '.axk .ecg{stroke-dasharray:420;animation:axk-ecg 1.6s linear infinite}',
    '.axk-mon2{position:absolute;right:1.6%;top:3%;width:clamp(118px,19%,190px);z-index:1;filter:drop-shadow(0 10px 14px rgba(13,24,56,.35));pointer-events:none}',
    '.axk-mon2 svg{display:block;width:100%;height:auto}',
    '.axk .mon-al .mon-dis{animation:axk-mal .8s steps(2) infinite}',
    '@keyframes axk-mal{50%{stroke:#FF6B5A}}',
    '.axk .mon-uyari{animation:axk-blink .8s steps(2) infinite}',
    '.axk-ses[aria-pressed="true"]{background:#2E8E5B}',
    '@media (max-width:700px){.axk-mon2{right:auto;left:50%;transform:translateX(-50%);top:2%;width:clamp(96px,26%,150px)}}',
    '@keyframes axk-ecg{from{stroke-dashoffset:420}to{stroke-dashoffset:0}}',
    '.axk .alarm{animation:axk-al .7s steps(2) infinite}',
    '@keyframes axk-al{50%{fill:#FF6B5A}}',
    '.axk .lamp{animation:axk-lamp 5s ease-in-out infinite}',
    '@keyframes axk-lamp{50%{opacity:.75}}',
    '.axk .drip{animation:axk-drip 1.8s ease-in infinite}',
    '@keyframes axk-drip{0%{transform:translateY(0);opacity:0}20%{opacity:1}100%{transform:translateY(26px);opacity:0}}',
    '.axk .sway{animation:axk-sway 6s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%}',
    '@keyframes axk-sway{50%{transform:rotate(2deg)}}',
    '.axk .gest{animation:axk-gest .9s ease-in-out 2 alternate;transform-box:fill-box;transform-origin:15% 10%}',
    '@keyframes axk-gest{to{transform:rotate(-18deg)}}',
    '.axk-pop{position:absolute;z-index:3;left:50%;top:14px;transform:translateX(-50%);padding:10px 16px;border-radius:12px;background:#FFFDF8;border:2px solid #0D1838;box-shadow:0 14px 28px -14px rgba(0,0,0,.5);font-weight:700;font-size:15px;max-width:min(90%,520px);text-align:center;animation:axk-pop .35s ease both}',
    '.axk-pop small{display:block;font-weight:500;color:#46506A;font-size:13px;margin-top:2px}',
    '@media (max-width:900px){.axk-body{grid-template-columns:minmax(0,1fr)}.axk-side{display:none}.axk-side.on{display:block;position:absolute;inset:auto 0 0 0;max-height:60%;z-index:3;border-top:3px solid #0D1838}.axk-steps{display:none}.axk-panel{max-height:none;flex:1}.axk-scene{flex:none;min-height:0;aspect-ratio:1000/560}}',
    '@media (min-width:901px){.axk-nb:not(.axk-ses):not(.axk-on){display:none}}',
    /* 06.11.2026: canlı fizyoloji, müdahale, elle muayene, serbest soru, sinematik kamera */
    '.axk-nb.axk-on{background:#2E9C86}.axk-nb.axk-on:hover{background:#38B39A}.axk-nb[aria-pressed="true"]{box-shadow:inset 0 0 0 2px #7FE0C2}',
    '.axk-vb{position:absolute;left:10px;top:10px;z-index:3;display:flex;flex-wrap:wrap;gap:6px;max-width:calc(100% - 20px);pointer-events:none}',
    '.axk-vb span{padding:4px 9px;border-radius:999px;background:rgba(11,18,34,.82);color:#E4ECFF;font:700 12px "JetBrains Mono",monospace}',
    '.axk-vb .nw{background:#2E8E5B}.axk-vb .nw.o{background:#C98A1E}.axk-vb .nw.y{background:#C9483B;animation:axk-nwp 1.2s ease-in-out infinite}',
    '@keyframes axk-nwp{50%{box-shadow:0 0 0 6px rgba(201,72,59,.25)}}',
    '.axk-kriz{position:absolute;left:50%;top:52px;z-index:4;transform:translateX(-50%);max-width:min(92%,520px);padding:10px 16px;border-radius:12px;background:#C9483B;color:#fff;font-weight:700;font-size:14px;box-shadow:0 14px 30px -12px rgba(0,0,0,.6);animation:axk-kz .9s ease-in-out infinite alternate;text-align:center}',
    '@keyframes axk-kz{to{transform:translateX(-50%) scale(1.03)}}',
    '.axk-mud{position:absolute;left:10px;bottom:10px;z-index:3;display:flex;flex-wrap:wrap;gap:6px;max-width:calc(100% - 20px)}',
    '.axk-mud b{flex-basis:100%;font:700 11px "JetBrains Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.6)}',
    '.axk-mud button{min-height:36px;padding:0 12px;border:2px solid #0D1838;border-radius:999px;background:#fff;color:#0D1838;font:700 13px "Instrument Sans",system-ui,sans-serif;cursor:pointer;box-shadow:2px 2px 0 #0D1838}',
    '.axk-mud button:disabled{opacity:.55;cursor:default;box-shadow:none}.axk-mud button.ok{background:#E3F4EA;border-color:#1E8A55}.axk-mud button.no{background:#FDECEA;border-color:#C9483B}',
    '.axk-trend{margin:10px 0 0;padding:10px;border-radius:12px;background:#0B1222;color:#C9D2E4}.axk-trend svg{display:block;width:100%;height:84px}.axk-trend small{font:700 10.5px "JetBrains Mono",monospace;letter-spacing:.1em;color:#8FA0C4}',
    '.axk-serbest{display:flex;gap:6px;margin-top:10px;align-items:center}',
    '.axk-serbest input{flex:1;min-width:0;min-height:42px;padding:0 12px;border:1.5px solid #9AA6BC;border-radius:12px;font:15px "Instrument Sans",system-ui,sans-serif;background:#fff;color:#0D1838}',
    '.axk-serbest input:focus{outline:none;border-color:#2F6BFF;box-shadow:0 0 0 3px rgba(47,107,255,.18)}',
    '.axk-serbest button{min-height:42px;padding:0 14px;border:1.5px solid #0D1838;border-radius:12px;background:#0D1838;color:#fff;font-weight:700;cursor:pointer}',
    '.axk-sg{display:flex;align-items:center;gap:10px;margin-top:10px;flex-wrap:wrap}',
    '.axk-sg .sg{display:inline-flex;align-items:center;gap:7px;min-height:36px;padding:0 13px;border:1.5px solid #0D1838;border-radius:999px;background:#fff;color:#0D1838;font-weight:700;font-size:13.5px;cursor:pointer}',
    '.axk-sg .sg i{width:10px;height:10px;border-radius:50%;background:#9AA6BC}.axk-sg .sg[aria-pressed=true]{background:#2E8E5B;border-color:#2E8E5B;color:#fff}.axk-sg .sg[aria-pressed=true] i{background:#fff;animation:axk-nwp 1.4s infinite}',
    '.axk-sg .sg-d{font-size:12.5px;color:#46506A;line-height:1.4}',
    '.axk-dinle{position:absolute;z-index:3;left:50%;bottom:16px;transform:translateX(-50%);display:flex;align-items:center;gap:9px;max-width:min(86%,560px);padding:9px 15px;border-radius:999px;background:rgba(13,24,56,.86);color:#fff;font-size:14px;box-shadow:0 14px 30px -14px rgba(0,0,0,.55)}',
    '.axk-dinle b{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#7FE0C2}.axk-dinle .tx{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.axk-dinle .dl{display:inline-flex;align-items:center;gap:2px;height:18px}.axk-dinle .dl i{width:3px;height:6px;border-radius:2px;background:#7FE0C2;animation:axk-dl .9s ease-in-out infinite}',
    '.axk-dinle .dl i:nth-child(2){animation-delay:.12s}.axk-dinle .dl i:nth-child(3){animation-delay:.24s}.axk-dinle .dl i:nth-child(4){animation-delay:.36s}.axk-dinle .dl i:nth-child(5){animation-delay:.48s}',
    '@keyframes axk-dl{50%{height:17px}}',
    '.axk-serbest button.mik{background:#fff;color:#0D1838;padding:0 10px}.axk-serbest button.mik.on{background:#C9483B;border-color:#C9483B;color:#fff;animation:axk-nwp 1s infinite}',
    '.axk-serbest-n{margin:4px 0 0;font-size:12px;color:#6A7593}',
    '.axk-scene svg.room{transition:transform .9s cubic-bezier(.3,.7,.2,1)}',
    '.axk-scene svg.room.kamera{animation:axk-kam 1.8s cubic-bezier(.25,.7,.2,1) both}',
    '@keyframes axk-kam{from{transform:scale(1.32) translate(-9%,3%);filter:blur(3px)}60%{filter:none}to{transform:none}}',
    '@media (max-width:700px){.axk-top{flex-wrap:wrap;gap:6px;padding:8px 10px}.axk-top .t{flex:1 1 calc(100% - 50px)}.axk-top .axk-x{order:1}.axk-top .axk-nb{order:2;min-height:34px;padding:0 10px;font-size:13px}.axk-vb{gap:4px}.axk-vb span{font-size:10.5px;padding:3px 7px}.axk-mud button{min-height:32px;font-size:12px;padding:0 9px}.axk-kriz{top:40px;font-size:12.5px}}',
    '@media (prefers-reduced-motion:reduce){.axk-scene svg.room{transition:none!important;animation:none!important;transform:none!important}.axk-kriz,.axk-vb .nw.y{animation:none}}',
    '@media (prefers-reduced-motion:reduce){.axk,.axk *{animation:none!important;transition:none!important}}'
  ].join('\n');

  /* ----------------------------- karakterler ----------------------------- */
  var TEN = ['#F2C7A1', '#E8B48A', '#D49A6A', '#B97E52'];
  /* 27.11.2026 · Defne Hoca kalitesinde çizim: yumuşak ışık-gölge (gradyan), ince kontur, gerçek göz
     (beyaz, iris, bebek, parıltı; .bebek grubu sahnede konuşana / imlece bakar), kulak, burun, saç parlaması.
     Sınıflar ve koordinatlar eskisiyle aynı (kisi, breath, kolL, kolR, bas, blink, mouth, data-yz),
     böylece sahneler, Medica bekleme salonu ve animasyonlar değişmeden çalışır. */
  var KQ = 0, KONTUR = '#2B2340', DUDAK = '#C24E5A';
  var ton = function (h, k) {
    h = String(h || '#888').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&');
    var n = parseInt(h, 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255];
    return '#' + c.map(function (v) { v = Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)); return ('0' + Math.max(0, Math.min(255, v)).toString(16)).slice(-2); }).join('');
  };
  var IRIS = ['#5B3A26', '#3E2A1E', '#4C6E8E', '#5E7A3E'];
  var irisOf = function (o) { if (o.goz) return o.goz; var s = String(o.ad || '') + String(o.sac || '') + String(o.kiyafet || ''), h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 97; return IRIS[h % 7 < 5 ? (h % 2) : 2 + h % 2]; };
  var gradyan = function (id, ten, sac, kiy, pan, doktor) {
    return '<defs>' +
      '<radialGradient id="' + id + 't" cx="42%" cy="34%" r="74%"><stop offset="0" stop-color="' + ton(ten, .24) + '"/><stop offset=".6" stop-color="' + ten + '"/><stop offset="1" stop-color="' + ton(ten, -.17) + '"/></radialGradient>' +
      '<linearGradient id="' + id + 's" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="' + ton(sac, .3) + '"/><stop offset=".55" stop-color="' + sac + '"/><stop offset="1" stop-color="' + ton(sac, -.28) + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'k" x1="0" y1="0" x2="1" y2=".6"><stop offset="0" stop-color="' + ton(kiy, .2) + '"/><stop offset=".55" stop-color="' + kiy + '"/><stop offset="1" stop-color="' + ton(kiy, -.24) + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'p" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + ton(pan, .14) + '"/><stop offset="1" stop-color="' + ton(pan, -.22) + '"/></linearGradient>' +
      (doktor ? '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".68" stop-color="#F3F6FA"/><stop offset="1" stop-color="#D9E0EA"/></linearGradient>' : '') +
      '</defs>';
  };
  /* göz: beyaz, iris, bebek, parıltı; üst kapak çizgisi (kadında kirpik) */
  var gozler = function (gy, iris, k, yasli) {
    var s = '<g class="blink">';
    [-12, 12].forEach(function (x) { s += '<ellipse cx="' + x + '" cy="' + gy + '" rx="5.4" ry="' + (yasli ? 5 : 6) + '" fill="#FFFFFF" stroke="' + KONTUR + '" stroke-width=".8" stroke-opacity=".35"/>'; });
    s += '<g class="bebek">';
    [-12, 12].forEach(function (x) { s += '<circle cx="' + x + '" cy="' + (gy + .4) + '" r="3.7" fill="' + iris + '"/><circle cx="' + x + '" cy="' + (gy + .4) + '" r="1.9" fill="#0D1838"/><circle cx="' + (x + 1.3) + '" cy="' + (gy - 1.2) + '" r="1.2" fill="#FFFFFF"/>'; });
    s += '</g>';
    s += '<path d="M-17.8 ' + (gy - 1.6) + ' Q-12 ' + (gy - 7.6) + ' -6.2 ' + (gy - 1.6) + ' M17.8 ' + (gy - 1.6) + ' Q12 ' + (gy - 7.6) + ' 6.2 ' + (gy - 1.6) + '" stroke="#0D1838" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
    if (k) s += '<path d="M-17.6 ' + (gy - 2) + ' l-3 -1.6 M17.6 ' + (gy - 2) + ' l3 -1.6 M-16 ' + (gy - 4.6) + ' l-1.8 -2.4 M16 ' + (gy - 4.6) + ' l1.8 -2.4" stroke="#0D1838" stroke-width="1.7" stroke-linecap="round"/>';
    if (yasli) s += '<path d="M-18 ' + (gy + 5) + ' q6 3 11 1 M18 ' + (gy + 5) + ' q-6 3 -11 1" stroke="#0D1838" stroke-width="1" fill="none" opacity=".25"/>';
    return s + '</g>';
  };
  /* kol: koyu kenar + kumaş + ışık çizgisi */
  var kolCiz = function (d, w, ana, kenar) { return '<path d="' + d + '" stroke="' + kenar + '" stroke-width="' + (w + 4) + '" stroke-linecap="round" fill="none"/><path d="' + d + '" stroke="' + ana + '" stroke-width="' + w + '" stroke-linecap="round" fill="none"/>'; };
  /* yüz ifadeleri (ayakta/oturan figür): kaş + ağız (+ ter damlası / yanak) */
  var KAS = function (d, w) { return '<path d="' + d + '" stroke="#3A2A22" stroke-width="' + (w || 2.4) + '" fill="none" stroke-linecap="round"/>'; };
  var AGIZ = function (d, dolu) { return '<path class="mouth" d="' + d + '" stroke="#7A2E22" stroke-width="' + (dolu ? 1.4 : 2.6) + '" fill="' + (dolu ? DUDAK : 'none') + '" stroke-linecap="round" stroke-linejoin="round"/>'; };
  var YUZ = {
    normal: KAS('M-20 -305 q8 -5 14 -1 M20 -305 q-8 -5 -14 -1') + AGIZ('M-9.5 -273 Q0 -262.5 9.5 -273 Q4 -270.6 0 -271.4 Q-4 -270.6 -9.5 -273 Z', true) + '<path d="M-5.6 -271.4 Q0 -269.6 5.6 -271.4" stroke="#fff" stroke-width="1.4" fill="none" opacity=".85"/>',
    agri: KAS('M-21 -301 q5 -5 13 -6 M21 -301 q-5 -5 -13 -6', 2.8) + '<path d="M-3.4 -305 q1.6 3 .4 6 M3.4 -305 q-1.6 3 -.4 6" stroke="#8A4A34" stroke-width="1.3" fill="none" stroke-linecap="round" opacity=".6"/>' + AGIZ('M-10 -268 q10 -7 20 0 q-10 -3 -20 0 z', true) + '<path d="M-7 -268.6 h14" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><path d="M-30 -313 l-6 3 M-30 -293 l-7 -1" stroke="#0D1838" stroke-width="1.6" stroke-linecap="round" opacity=".55"/><path d="M31 -322 q5 8 0 11 q-5 -3 0 -11z" fill="#7DB7E8"/>',
    uzgun: KAS('M-20 -303 l12 -3 M20 -303 l-12 -3') + AGIZ('M-9 -269 q9 -6 18 0'),
    endise: KAS('M-21 -308 q6 -6 13 -3 M21 -308 q-6 -6 -13 -3') + AGIZ('M-8 -271 q4 -4 8 0 q4 4 8 0') + '<path d="M28 -318 q4 7 0 10 q-4 -3 0 -10z" fill="#7DB7E8" opacity=".85"/>',
    rahat: KAS('M-20 -307 q8 -6 14 -2 M20 -307 q-8 -6 -14 -2') + AGIZ('M-12 -275 Q0 -259 12 -275 Q0 -271 -12 -275 Z', true) + '<path d="M-8 -273 Q0 -270.6 8 -273" stroke="#fff" stroke-width="1.6" fill="none"/><ellipse cx="-22" cy="-280" rx="6.5" ry="3.8" fill="#E8826F" opacity=".5"/><ellipse cx="22" cy="-280" rx="6.5" ry="3.8" fill="#E8826F" opacity=".5"/>'
  };
  /* yatan figür (yan görünüş): kaş + ağız */
  var YUZY = {
    normal: '<path class="mouth" d="M24 -14 q5 3 9 0" stroke="#7A2E22" stroke-width="2.6" fill="none" stroke-linecap="round"/>',
    agri: '<path d="M13 -40 l10 4" stroke="#3A2A22" stroke-width="2.4" stroke-linecap="round"/><path class="mouth" d="M24 -12 q5 -4 9 0" stroke="#7A2E22" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M4 -52 q4 7 0 10 q-4 -3 0 -10z" fill="#7DB7E8"/>',
    uzgun: '<path d="M14 -37 l10 -3" stroke="#3A2A22" stroke-width="2.2" stroke-linecap="round"/><path class="mouth" d="M24 -12 q5 -4 9 0" stroke="#7A2E22" stroke-width="2.6" fill="none" stroke-linecap="round"/>',
    endise: '<path d="M13 -41 q5 -4 11 -1" stroke="#3A2A22" stroke-width="2.2" fill="none" stroke-linecap="round"/><path class="mouth" d="M23 -13 q2.5 -3 5 0 q2.5 3 5 0" stroke="#7A2E22" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
    rahat: '<path d="M13 -41 q6 -5 12 -1" stroke="#3A2A22" stroke-width="2.2" fill="none" stroke-linecap="round"/><path class="mouth" d="M22 -16 q6 7 12 0 z" stroke="#7A2E22" stroke-width="2" fill="' + DUDAK + '" stroke-linecap="round"/>'
  };
  /* ===================== Karakter 2 (01.01.2027) =====================
     Kafa: büyük gözlü, güler yüzlü hastane çizimi. Beden: iki eklemli kol, gerçek el, dizli bacak.
     Her ayakta figür iki görünüş taşır: .k2-on (önden) ve .k2-yan (gövde yandan, yüz bize dönük). Üst öğeye
     "yuruyor" sınıfı gelince yan görünüş açılıp adım atar, sınıf kalkınca öne döner (KISI_CSS; kendiliğinden eklenir).
     Ayaklar (0,0), yetişkin ≈ 340 birim. Eski sınıflar (kisi, breath, kolL, kolR, bas, blink, bebek, mouth, data-yz) korunur. */
  var KISI_CSS = [
    '.k2-on,.k2-yan{transition:transform .28s cubic-bezier(.3,.7,.4,1),opacity 0s .13s;transform-box:fill-box;transform-origin:50% 100%}',
    '.k2-yan{opacity:0;transform:scaleX(.3);pointer-events:none}',
    '.yuruyor .k2-yan{opacity:1;transform:none}.yuruyor .k2-on{opacity:0;transform:scaleX(.3)}',
    '.yuruyor .k2-yan .y-but{animation:k2but var(--a,1s) linear infinite}.yuruyor .k2-yan .y-diz{animation:k2diz var(--a,1s) linear infinite}',
    '.yuruyor .k2-yan .y-ust{animation:k2ust var(--a,1s) ease-in-out infinite}.yuruyor .k2-yan .y-on{animation:k2on var(--a,1s) ease-in-out infinite}',
    '.yuruyor .k2-yan .uz *{animation-delay:calc(var(--a,1s) * -.5)}',
    '.yuruyor .k2-yan .y-yay{animation:k2yay calc(var(--a,1s) / 2) ease-in-out infinite}',
    '.yuruyor .k2-yan .iten .y-ust,.yuruyor .k2-yan .iten .y-on{animation:none}',
    '@keyframes k2but{0%{transform:rotate(-25deg)}50%{transform:rotate(22deg)}62%{transform:rotate(14deg)}82%{transform:rotate(-22deg)}100%{transform:rotate(-25deg)}}',
    '@keyframes k2diz{0%{transform:rotate(3deg)}14%{transform:rotate(12deg)}34%{transform:rotate(4deg)}50%{transform:rotate(20deg)}66%{transform:rotate(54deg)}86%{transform:rotate(14deg)}100%{transform:rotate(3deg)}}',
    '@keyframes k2ust{0%,100%{transform:rotate(24deg)}50%{transform:rotate(-22deg)}}',
    '@keyframes k2on{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(-30deg)}}',
    '@keyframes k2yay{0%,100%{transform:translateY(3px)}50%{transform:translateY(-3px)}}',
    '.k2-selam{display:none}.selam .k2-selam{display:inline}.selam .k2-r{display:none}',
    '.selam .k2-el{animation:k2el .5s ease-in-out infinite alternate}@keyframes k2el{from{transform:rotate(-16deg)}to{transform:rotate(16deg)}}',
    '@media (prefers-reduced-motion:reduce){.k2-on,.k2-yan{transition:none}.k2-yan *,.k2-el{animation:none!important}}'
  ].join('');
  var cssKoy = function () { try { if (typeof document === 'undefined' || !document.head || document.getElementById('axk-kisi-css')) return; var st = document.createElement('style'); st.id = 'axk-kisi-css'; st.textContent = KISI_CSS; document.head.appendChild(st); } catch (e) {} };
  var R1 = function (n) { return Math.round(n * 10) / 10; };
  /* eklem: içerik (x,y) çevresinde döner (transform-origin'e güvenmez, her tarayıcıda aynı) */
  var eklem = function (x, y, cls, ic) { return '<g transform="translate(' + x + ' ' + y + ')"><g class="' + cls + '"><g transform="translate(' + (-x) + ' ' + (-y) + ')">' + ic + '</g></g></g>'; };
  var hash = function (s) { s = String(s || ''); var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973; return h; };
  var parca = function (a, b, w, renk) { return '<path d="M' + a[0] + ' ' + a[1] + ' L' + b[0] + ' ' + b[1] + '" stroke="' + renk + '" stroke-width="' + w + '" stroke-linecap="round" fill="none"/>'; };
  /* el: avuç, başparmak, parmak araları; w bilek, (ux,uy) önkol yönü */
  var elCiz = function (w, ux, uy, c, acik) {
    var d = R1(Math.atan2(uy, ux) * 180 / Math.PI - 90), f = c.eldiven || 'url(#' + c.id + 't)', k = ton(c.eldiven || c.ten, -.3);
    var s = '<g transform="translate(' + R1(w[0] + ux * 8) + ' ' + R1(w[1] + uy * 8) + ') rotate(' + d + ')">';
    if (acik) s += [[-7.5, 14], [-2.6, 17], [2.4, 16.5], [7, 13]].map(function (p) { return '<rect x="' + (p[0] - 2.4) + '" y="2" width="4.8" height="' + p[1] + '" rx="2.4" fill="' + f + '" stroke="' + k + '" stroke-width=".7"/>'; }).join('') + '<ellipse cx="0" cy="1" rx="10" ry="8.6" fill="' + f + '"/><rect x="8" y="-6" width="5" height="13" rx="2.5" transform="rotate(-42 10 0)" fill="' + f + '" stroke="' + k + '" stroke-width=".7"/>';
    else s += '<path d="M-7.6 -5 C-9.4 3 -7.8 11.4 -1.6 13 C5 14 8.8 8.4 8.2 -4 Z" fill="' + f + '" stroke="' + k + '" stroke-width="1"/><ellipse cx="-7.4" cy="1" rx="3.1" ry="5.8" transform="rotate(-22 -7.4 1)" fill="' + f + '" stroke="' + k + '" stroke-width=".9"/><path d="M-2.4 7 v4.6 M1.6 7.4 v4.6 M5 6.4 v4" stroke="' + k + '" stroke-width=".9" stroke-linecap="round" opacity=".55"/>';
    return s + '</g>';
  };
  /* iki parçalı kol. kısa: kısa kollu forma, önkol ten */
  var kolSeg = function (p, c, koyu) {
    var s = p[0], e = p[1], w = p[2], a = koyu ? c.kolKoyu : c.kol, k = c.kolK, dx = w[0] - e[0], dy = w[1] - e[1], L = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / L, uy = dy / L;
    var ust = parca(s, e, 23.4, k) + parca(s, e, 20.6, a), alt;
    if (c.kisaKol) { var t = c.eldiven && 0 ? c.eldiven : 'url(#' + c.id + 't)', u = [R1(s[0] + (e[0] - s[0]) * .72), R1(s[1] + (e[1] - s[1]) * .72)]; ust = parca(s, e, 17.4, ton(c.ten, -.26)) + parca(s, e, 15.4, c.ten) + parca(s, u, 24.4, k) + parca(s, u, 21.6, a); alt = parca(e, w, 16.4, ton(c.ten, -.26)) + parca(e, w, 14.4, c.ten); void t; }
    else { var duzUc = function (n) { return [R1(w[0] + ux * n), R1(w[1] + uy * n)]; }, kt = function (q, r, g, rn) { return '<path d="M' + q[0] + ' ' + q[1] + ' L' + r[0] + ' ' + r[1] + '" stroke="' + rn + '" stroke-width="' + g + '" fill="none"/>'; }; alt = parca(e, duzUc(-5), 21, k) + kt(duzUc(-6), duzUc(6), 20.4, k) + parca(e, duzUc(-6), 18.2, a) + kt(duzUc(-7), duzUc(4.6), 18, c.manset || ton(koyu ? ton(c.ust, -.2) : c.beyaz ? '#EEF2F7' : c.ust, c.beyaz ? 0 : -.12)); }
    ust += '<path d="M' + R1(s[0] - 4) + ' ' + R1(s[1] + 2) + ' L' + R1(s[0] + (e[0] - s[0]) * .6 - 4) + ' ' + R1(s[1] + (e[1] - s[1]) * .6) + '" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="' + (koyu ? .06 : .17) + '"/>';
    return { ust: ust, alt: elCiz(w, ux, uy, c, p.acik) + alt, e: e };
  };
  var KOL = {
    L: [[-44, -232], [-57, -187], [-57, -146]], R: [[44, -232], [57, -187], [57, -146]],
    oturL: [[-44, -232], [-56, -186], [-24, -152]], oturR: [[44, -232], [57, -187], [36, -150]],
    dosya: [[44, -232], [60, -188], [30, -170]], aski: [[-44, -232], [-54, -188], [-8, -186]], baston: [[44, -232], [62, -190], [74, -150]]
  };
  var kolTam = function (p, c, koyu) { var k = kolSeg(p, c, koyu); return k.alt + k.ust; };

  /* ---------- kıyafet: gövde önden ---------- */
  var GOVDE_D = 'M-24 -250 C-40 -248 -48 -243 -49 -230 L-45 -172 C-44 -152 -45 -140 -46 -126 C-20 -119 20 -119 46 -126 C45 -140 44 -152 45 -172 L49 -230 C48 -243 40 -248 24 -250 Z';
  var kartLanyard = function (renk, ten, sac) { return '<path d="M-17 -250 L-3 -202 M17 -250 L3 -202" stroke="' + renk + '" stroke-width="3" fill="none"/><rect x="-10" y="-203" width="20" height="26" rx="3" fill="#fff" stroke="#CDD6E2" stroke-width="1.6"/><rect x="-10" y="-203" width="20" height="6" rx="2" fill="' + renk + '"/><circle cx="0" cy="-190" r="4.4" fill="' + ten + '"/><path d="M-4 -191.5 q4 -6 8 0" fill="' + sac + '"/><path d="M-6 -182 h12" stroke="#9AA6B8" stroke-width="2"/>'; };
  var steteskop = function () { return '<g fill="none" stroke="#2E3A5C" stroke-width="3.5" stroke-linecap="round"><path d="M-19 -251 C-28 -226 -20 -204 -4 -200 M19 -251 C28 -226 20 -204 4 -200 M-4 -200 C2 -199 5 -196 5 -190 C5 -176 11 -172 11 -165"/></g><circle cx="11" cy="-159" r="7" fill="#C9D1DC" stroke="#2E3A5C" stroke-width="3"/><circle cx="9" cy="-161" r="2" fill="#fff" opacity=".8"/>'; };
  var govdeOn = function (o, c) {
    var f = 'url(#' + c.id + 'k)', t = 'url(#' + c.id + 't)', kk = c.ustK, s = '', m = c.meslek;
    var taban = '<path d="' + GOVDE_D + '" fill="' + f + '" stroke="' + kk + '" stroke-width="1.4"/><path d="M26 -247 C40 -240 42 -222 44 -128 L31 -123 C34 -170 35 -214 26 -247 Z" fill="#0D1838" opacity=".08"/>';
    var vyaka = '<path d="M-14 -251 L0 -226 L14 -251 Z" fill="' + t + '"/><path d="M-15 -251 L0 -225 L15 -251" stroke="' + kk + '" stroke-width="4" fill="none" stroke-linejoin="round"/>';
    if (m === 'doktor') {
      s += taban + vyaka;
      s += '<path d="M-26 -250 C-42 -249 -52 -243 -53 -230 L-58 -92 L-15 -92 L-12 -210 Z M26 -250 C42 -249 52 -243 53 -230 L58 -92 L15 -92 L12 -210 Z" fill="url(#' + c.id + 'b)" stroke="#CDD6E2" stroke-width="2.2" stroke-linejoin="round"/>';
      s += '<path d="M-26 -250 L-12 -210 L-23 -198 L-32 -236 Z M26 -250 L12 -210 L23 -198 L32 -236 Z" fill="#fff" stroke="#CDD6E2" stroke-width="1.8" stroke-linejoin="round"/><path d="M-50 -148 h25 v20 h-25 z M25 -148 h25 v20 h-25 z M27 -198 h18" stroke="#CDD6E2" stroke-width="2" fill="none" stroke-linejoin="round"/>';
      s += '<rect x="32" y="-211" width="4.5" height="17" rx="2" fill="#2F6BFF"/><rect x="38" y="-209" width="4.5" height="15" rx="2" fill="#E5544A"/>';
      s += '<path d="M-37 -212 v-7" stroke="#9AA6B8" stroke-width="2"/><rect x="-49" y="-212" width="25" height="30" rx="3" fill="#fff" stroke="#CDD6E2" stroke-width="1.8"/><rect x="-49" y="-212" width="25" height="7.5" rx="3" fill="' + c.vurgu + '"/><circle cx="-36.5" cy="-196" r="4.8" fill="' + c.ten + '"/><path d="M-40.5 -198 q4 -6.6 8 0" fill="' + c.sac + '"/><path d="M-44 -187 h15" stroke="#9AA6B8" stroke-width="2"/>' + steteskop();
    } else if (m === 'eczaci') {
      s += '<path d="M-24 -251 C-42 -249 -52 -243 -53 -230 L-57 -92 C-20 -86 20 -86 57 -92 L53 -230 C52 -243 42 -249 24 -251 Z" fill="url(#' + c.id + 'b)" stroke="#CDD6E2" stroke-width="2.2"/><path d="M-13 -251 L0 -224 L13 -251 Z" fill="' + f + '"/><path d="M-8 -251 L0 -236 L8 -251 Z" fill="' + t + '"/><path d="M-14 -251 L0 -222 L-14 -214 L-24 -246 Z M14 -251 L0 -222 L14 -214 L24 -246 Z" fill="#fff" stroke="#CDD6E2" stroke-width="1.8" stroke-linejoin="round"/><path d="M0 -218 V-90 M-48 -146 h25 v20 h-25 z M23 -146 h25 v20 h-25 z" stroke="#CDD6E2" stroke-width="2" fill="none"/>' + [-204, -182, -160, -138].map(function (y) { return '<circle cx="6" cy="' + y + '" r="2.2" fill="#B8C2CE"/>'; }).join('');
      s += '<g transform="translate(-34 -200)"><rect x="-11" y="-11" width="22" height="22" rx="5" fill="#2E8E5B"/><path d="M0 -7 V7 M-7 0 H7" stroke="#fff" stroke-width="5"/></g><rect x="26" y="-206" width="20" height="8" rx="2" fill="#fff" stroke="#CDD6E2" stroke-width="1.4"/><path d="M29 -202 h13" stroke="#9AA6B8" stroke-width="2"/>';
    } else if (m === 'hemsire') {
      s += taban + vyaka + '<path d="M-45 -176 C-44 -160 -45 -142 -46 -130 M45 -176 C44 -160 45 -142 46 -130" stroke="#fff" stroke-width="3" opacity=".55"/><path d="M18 -206 h20 v20 q-10 6 -20 0 z M-40 -152 h22 v18 h-22 z M18 -152 h22 v18 h-22 z" fill="' + ton(c.ust, -.09) + '" stroke="' + kk + '" stroke-width="1.2" stroke-linejoin="round"/><path d="M23 -214 v12 M29 -212 v10" stroke="#E5544A" stroke-width="3" stroke-linecap="round"/><path d="M29 -212 v10" stroke="#2F6BFF" stroke-width="3" stroke-linecap="round"/>';
      s += '<g transform="translate(-28 -205)"><rect x="-3" y="-9" width="6" height="7" fill="#C9D1DC"/><circle r="7" cy="4" fill="#fff" stroke="#8D98A8" stroke-width="2"/><path d="M0 4 v-4 M0 4 h3" stroke="#0D1838" stroke-width="1.4"/></g><rect x="-38" y="-184" width="22" height="9" rx="2" fill="#fff" stroke="#CDD6E2" stroke-width="1"/><path d="M-35 -179.5 h15" stroke="#9AA6B8" stroke-width="2"/>';
    } else if (m === 'bakici') s += taban + vyaka + '<path d="M-47 -196 C-20 -190 20 -190 47 -196" stroke="#F2E27A" stroke-width="7" fill="none"/><path d="M-40 -152 h22 v18 h-22 z M18 -152 h22 v18 h-22 z" fill="none" stroke="' + kk + '" stroke-width="1.4"/>' + kartLanyard('#2E3A5C', c.ten, c.sac);
    else if (m === 'cerrah') s += taban + vyaka + '<path d="M-46 -150 C-20 -144 20 -144 46 -150" stroke="' + ton(c.ust, .3) + '" stroke-width="5" fill="none"/><path d="M18 -206 h20 v20 h-20 z" fill="none" stroke="' + kk + '" stroke-width="1.4"/>';
    else if (m === 'fizyo') s += taban + '<path d="M-12 -251 L0 -232 L12 -251 Z" fill="' + t + '"/><path d="M-20 -252 L-2 -232 L-18 -228 Z M20 -252 L2 -232 L18 -228 Z" fill="' + ton(c.ust, .3) + '" stroke="' + kk + '" stroke-width="1.2" stroke-linejoin="round"/><path d="M0 -232 v18" stroke="' + kk + '" stroke-width="1.6"/><path d="M-48 -222 C-46 -200 -45 -170 -46 -130 M48 -222 C46 -200 45 -170 46 -130" stroke="#fff" stroke-width="3.4" opacity=".7"/>' + kartLanyard('#E7B14A', c.ten, c.sac);
    else if (m === 'guvenlik') s += taban + '<path d="M-12 -251 L0 -232 L12 -251 Z" fill="' + t + '"/><path d="M-22 -252 L-2 -232 L-20 -226 Z M22 -252 L2 -232 L20 -226 Z" fill="' + ton(c.ust, .14) + '" stroke="' + kk + '" stroke-width="1.2"/><path d="M0 -232 V-134" stroke="' + kk + '" stroke-width="1.6"/><path d="M-40 -212 h22 v18 h-22 z M18 -212 h22 v18 h-22 z" fill="none" stroke="' + ton(c.ust, .3) + '" stroke-width="1.4"/><path d="M29 -226 l3 5 6 1 -4 4 1 6 -6 -3 -6 3 1 -6 -4 -4 6 -1 z" fill="#E8C36A" stroke="#A8862A" stroke-width=".8"/><rect x="-46" y="-136" width="92" height="11" rx="2" fill="#14161C"/><rect x="-7" y="-138" width="14" height="14" rx="2" fill="#E8C36A"/><rect x="28" y="-134" width="12" height="22" rx="3" fill="#2A2E3E"/>';
    else if (m === 'temizlik') s += taban + vyaka + '<path d="M-24 -214 H24 L30 -120 C10 -114 -10 -114 -30 -120 Z" fill="#E7B14A" stroke="#B9821F" stroke-width="1.4"/><path d="M-24 -214 L-16 -250 M24 -214 L16 -250" stroke="#E7B14A" stroke-width="5"/><path d="M-15 -170 h30 v24 q-15 6 -30 0 z" fill="#F0C46A" stroke="#B9821F" stroke-width="1.2"/>';
    else if (c.giysi === 'onluk') s += '<path d="M-24 -250 C-42 -248 -50 -243 -51 -230 L-54 -88 C-20 -82 20 -82 54 -88 L51 -230 C50 -243 42 -248 24 -250 Z" fill="' + f + '" stroke="' + kk + '" stroke-width="1.4"/><g fill="' + ton(c.ust, -.22) + '" opacity=".55">' + [[-30, -216], [-8, -206], [18, -214], [34, -190], [-38, -180], [-14, -172], [10, -178], [30, -156], [-30, -146], [-6, -138], [18, -136], [-40, -112], [-14, -106], [12, -104], [38, -118]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.6"/>'; }).join('') + '</g><path d="M-14 -250 Q0 -236 14 -250" fill="' + t + '" stroke="' + kk + '" stroke-width="2"/>';
    else if (c.giysi === 'gomlek') s += taban + '<path d="M-11 -250 L0 -233 L11 -250 Z" fill="' + t + '"/><path d="M-19 -251 L-2 -233 L-19 -227 Z M19 -251 L2 -233 L19 -227 Z" fill="' + ton(c.ust, .24) + '" stroke="' + kk + '" stroke-width="1.2" stroke-linejoin="round"/><path d="M0 -233 V-122" stroke="' + kk + '" stroke-width="1.6"/>' + [-218, -198, -178, -158, -138].map(function (y) { return '<circle cx="0" cy="' + y + '" r="1.9" fill="#fff" stroke="' + kk + '" stroke-width=".8"/>'; }).join('') + '<path d="M17 -210 h20 v19 h-20 z" fill="none" stroke="' + kk + '" stroke-width="1.2"/>';
    else if (c.giysi === 'hirka') s += '<path d="' + GOVDE_D + '" fill="#F4EFE4" stroke="#D8CDB4" stroke-width="1"/><path d="M-12 -250 L0 -236 L12 -250 Z" fill="' + t + '"/><path d="M-24 -250 C-40 -248 -48 -243 -49 -230 L-45 -172 L-47 -120 L-7 -118 L-4 -196 Z M24 -250 C40 -248 48 -243 49 -230 L45 -172 L47 -120 L7 -118 L4 -196 Z" fill="' + f + '" stroke="' + kk + '" stroke-width="1.4" stroke-linejoin="round"/>' + [-180, -160, -140].map(function (y) { return '<circle cx="-10" cy="' + y + '" r="2.6" fill="' + ton(c.ust, -.45) + '"/>'; }).join('') + '<path d="M-38 -150 h20 M18 -150 h20 M-46 -127 h38 M8 -127 h38" stroke="' + kk + '" stroke-width="1.8" opacity=".7"/>';
    else if (c.giysi === 'kapson') s += taban + '<path d="M-27 -252 C-20 -236 20 -236 27 -252 C24 -230 -24 -230 -27 -252 Z" fill="' + ton(c.ust, -.14) + '" stroke="' + kk + '" stroke-width="1.2"/><path d="M-8 -238 v22 M8 -238 v18" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".85"/><path d="M-26 -160 h52 l8 26 h-68 z" fill="' + ton(c.ust, -.08) + '" stroke="' + kk + '" stroke-width="1.2" stroke-linejoin="round"/>';
    else s += taban + (c.kadin && !c.cocuk ? '<path d="M-15 -250 Q0 -226 15 -250" fill="' + t + '" stroke="' + kk + '" stroke-width="2.4"/><path d="M-9 -246 Q0 -232 9 -246" stroke="#E8C36A" stroke-width="1.4" fill="none"/><circle cx="0" cy="-238" r="2.2" fill="#E8C36A"/>' : '<path d="M-14 -250 Q0 -234 14 -250" fill="' + t + '" stroke="' + kk + '" stroke-width="3"/>') + (c.cocuk ? '<g transform="translate(0 -186)">' + (c.h % 3 === 0 ? '<path d="M0 -15 l4.6 9.4 10.4 1.4 -7.6 7.2 1.8 10.3 -9.2 -5 -9.2 5 1.8 -10.3 -7.6 -7.2 10.4 -1.4 z" fill="#FFE07A"/>' : c.h % 3 === 1 ? '<path d="M-24 -6 h48 M-24 6 h48" stroke="#fff" stroke-width="6" opacity=".6"/>' : '<circle r="13" fill="#fff" opacity=".85"/><path d="M-6 2 q6 6 12 0 M-5 -4 v.1 M5 -4 v.1" stroke="#0D1838" stroke-width="2.6" stroke-linecap="round" fill="none"/>') + '</g>' : '') + '<path d="M-46 -133 C-20 -126 20 -126 46 -133" stroke="' + kk + '" stroke-width="1.8" fill="none" opacity=".5"/>';
    if (o.gebe) s += '<ellipse cx="4" cy="-152" rx="42" ry="36" fill="' + f + '" stroke="' + kk + '" stroke-width="1.4"/><path d="M-14 -174 q12 -9 27 -6" stroke="#fff" stroke-width="3" fill="none" opacity=".35" stroke-linecap="round"/>';
    return s;
  };
  /* gövde yandan */
  var govdeYan = function (o, c) {
    var f = 'url(#' + c.id + 'k)', kk = c.ustK, m = c.meslek, s = '';
    var D = 'M-8 -251 C-24 -249 -30 -240 -30 -222 L-27 -126 C-10 -120 12 -120 26 -126 C25 -150 27 -176 29 -200 C30 -230 24 -247 10 -251 Z';
    s += '<path d="' + D + '" fill="' + f + '" stroke="' + kk + '" stroke-width="1.4"/><path d="M-29 -224 C-30 -190 -28 -150 -27 -126 L-16 -124 C-16 -160 -18 -200 -17 -238 Z" fill="#0D1838" opacity=".09"/>';
    if (o.gebe) s += '<ellipse cx="20" cy="-158" rx="26" ry="32" fill="' + f + '" stroke="' + kk + '" stroke-width="1.4"/>';
    if (m === 'doktor' || m === 'eczaci') s += '<path d="M-8 -252 C-28 -250 -34 -240 -34 -222 L-38 -92 C-20 -86 6 -86 22 -92 L18 -200 L8 -252 Z" fill="url(#' + c.id + 'b)" stroke="#CDD6E2" stroke-width="2"/>' + (m === 'eczaci' ? '<path d="M8 -252 C24 -248 31 -232 30 -204 L34 -94 L20 -91 L16 -204 Z" fill="#fff" stroke="#CDD6E2" stroke-width="1.8"/>' : '<path d="M10 -252 C24 -248 30 -236 31 -214 L36 -96 L28 -94 L20 -214 Z" fill="#fff" stroke="#CDD6E2" stroke-width="1.8"/><path d="M4 -252 C14 -236 22 -222 22 -200 C22 -186 25 -180 26 -172" stroke="#2E3A5C" stroke-width="3.4" fill="none" stroke-linecap="round"/><circle cx="26" cy="-166" r="6" fill="#C9D1DC" stroke="#2E3A5C" stroke-width="2.6"/>') + '<path d="M-14 -150 h22 v20 h-22 z" fill="none" stroke="#CDD6E2" stroke-width="1.8"/>';
    else if (m === 'hemsire') s += '<path d="M-14 -152 h22 v18 h-22 z" fill="' + ton(c.ust, -.09) + '" stroke="' + kk + '" stroke-width="1.2"/><path d="M10 -251 L24 -230" stroke="' + kk + '" stroke-width="3"/>';
    else if (m === 'bakici') s += '<path d="M-30 -196 C-10 -191 12 -191 29 -196" stroke="#F2E27A" stroke-width="7" fill="none"/>';
    else if (m === 'temizlik') s += '<path d="M12 -218 L29 -214 L28 -122 L6 -120 Z" fill="#E7B14A" stroke="#B9821F" stroke-width="1.2"/>';
    else if (m === 'guvenlik') s += '<rect x="-28" y="-136" width="55" height="11" rx="2" fill="#14161C"/><rect x="-12" y="-134" width="12" height="22" rx="3" fill="#2A2E3E"/>';
    else if (c.giysi === 'onluk') s += '<path d="M-30 -140 L-34 -90 C-14 -84 12 -84 32 -90 L27 -140 Z" fill="' + f + '" stroke="' + kk + '" stroke-width="1.2"/>';
    else if (c.giysi === 'hirka') s += '<path d="M12 -250 C26 -244 30 -226 29 -200 L27 -122 L18 -121 C22 -170 20 -216 12 -250 Z" fill="#F4EFE4"/>';
    if (m === 'fizyo' || m === 'bakici') s += '<path d="M6 -250 L24 -204" stroke="' + (m === 'fizyo' ? '#E7B14A' : '#2E3A5C') + '" stroke-width="3"/><rect x="20" y="-205" width="8" height="24" rx="2" fill="#fff" stroke="#CDD6E2" stroke-width="1.4"/>';
    return s;
  };

  /* ---------- bacaklar ---------- */
  var ayk = function (x, y, c) { var a = c.ayk, k = c.aykK; return '<path d="M' + (x - 11) + ' ' + y + ' C' + (x - 13) + ' ' + (y - 12) + ' ' + (x - 8) + ' ' + (y - 16) + ' ' + x + ' ' + (y - 16) + ' C' + (x + 9) + ' ' + (y - 16) + ' ' + (x + 21) + ' ' + (y - 10) + ' ' + (x + 23) + ' ' + (y - 3) + ' C' + (x + 23) + ' ' + y + ' ' + (x + 20) + ' ' + (y + 1) + ' ' + (x + 16) + ' ' + (y + 1) + ' L' + (x - 9) + ' ' + (y + 1) + ' Z" fill="' + a + '" stroke="' + k + '" stroke-width="1.5" stroke-linejoin="round"/><path d="M' + (x - 9) + ' ' + (y - 1.5) + ' h28" stroke="' + (c.taban || k) + '" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>'; };
  var bacakOn = function (x, yon, c) {
    var f = 'url(#' + c.id + 'p)', k = ton(c.pan, -.42);
    return '<path d="M' + (x - 14) + ' -134 L' + (x + 14) + ' -134 L' + (x + 11.5) + ' -12 L' + (x - 11.5) + ' -12 Z" fill="' + f + '" stroke="' + k + '" stroke-width="1.2" stroke-linejoin="round"/><path d="M' + (x - 9) + ' -70 q9 5 18 0" stroke="' + k + '" stroke-width="1.2" fill="none" opacity=".4"/><g transform="translate(' + x + ' 0) scale(' + yon + ' 1)">' + ayk(0, 0, c) + '</g>';
  };
  var bacakYan = function (c, uz) {
    var f = uz ? ton(c.pan, -.24) : 'url(#' + c.id + 'p)', k = ton(c.pan, -.45), cc = uz ? Object.assign({}, c, { ayk: ton(c.ayk, -.12) }) : c;
    return '<g class="' + (uz ? 'uz' : 'yk') + '">' + eklem(0, -136, 'y-but', '<path d="M-14 -138 C-14 -146 14 -146 14 -138 L12 -70 C12 -62 -11 -62 -11 -70 Z" fill="' + f + '" stroke="' + k + '" stroke-width="1.2"/>' + eklem(0, -70, 'y-diz', '<path d="M-11.5 -72 C-11 -80 11.5 -80 12 -72 L10 -12 L-10 -12 Z" fill="' + f + '" stroke="' + k + '" stroke-width="1.2"/>' + ayk(0, 0, cc))) + '</g>';
  };
  var kolYan = function (c, uz) {
    var k = kolSeg([[0, -232], [0, -188], [0, -148]], c, uz);
    return '<g class="' + (uz ? 'uz' : 'yk') + (c.iten ? ' iten' : '') + '">' + (c.iten ? kolTam([[2, -230], [16, -188], [56, -172]], c, uz) : eklem(0, -232, 'y-ust', eklem(0, -188, 'y-on', k.alt) + k.ust)) + '</g>';
  };
  var bacakOtur = function (c, tk) {
    var f = 'url(#' + c.id + 'p)', k = ton(c.pan, -.42), s = '', yt = tk ? -14 : 0;
    [[56, ton(c.pan, -.18), -140], [76, f, -130]].forEach(function (v) { var x = v[0], y = v[2]; s += '<path d="M-36 ' + y + ' C-40 ' + (y - 14) + ' -20 ' + (y - 16) + ' -4 ' + (y - 13) + ' L' + x + ' ' + (y - 6) + ' C' + (x + 15) + ' ' + (y - 4) + ' ' + (x + 15) + ' ' + (y + 6) + ' ' + (x + 13) + ' ' + (y + 14) + ' L' + (x + 10) + ' ' + (-12 + yt) + ' L' + (x - 12) + ' ' + (-12 + yt) + ' L' + (x - 13) + ' ' + (y + 22) + ' L-26 ' + (y + 24) + ' C-40 ' + (y + 20) + ' -40 ' + (y + 10) + ' -36 ' + y + ' Z" fill="' + v[1] + '" stroke="' + k + '" stroke-width="1.2" stroke-linejoin="round"/>' + ayk(x - 1, yt, c); });
    return s;
  };
  var tekerlekli = function (on) { return on ? '<g fill="none"><circle cx="-14" cy="-44" r="43" stroke="#2A2E3E" stroke-width="6"/><circle cx="-14" cy="-44" r="36" stroke="#9AA6BC" stroke-width="2.4"/><path d="M-14 -80 V-8 M-50 -44 H22 M-39 -69 L11 -19 M11 -69 L-39 -19" stroke="#B8C2CE" stroke-width="1.6"/><circle cx="-14" cy="-44" r="6" fill="#5E6A86"/><circle cx="70" cy="-9" r="9" stroke="#2A2E3E" stroke-width="4"/><path d="M-34 -106 H64 L70 -20 M64 -106 L84 -24" stroke="#7E8AA6" stroke-width="5" stroke-linecap="round"/><path d="M74 -10 H104" stroke="#5E6A86" stroke-width="6" stroke-linecap="round"/><path d="M-30 -150 H36" stroke="#2A2E3E" stroke-width="8" stroke-linecap="round"/></g>' : '<g><rect x="-52" y="-236" width="16" height="136" rx="7" fill="#3A4566"/><path d="M-46 -236 h-22" stroke="#2A2E3E" stroke-width="7" stroke-linecap="round"/><rect x="-48" y="-116" width="112" height="14" rx="6" fill="#3A4566"/></g>'; };

  /* ---------- baş ---------- */
  var topla = function (L, f) { return '<g fill="' + f + '">' + L.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '"/>'; }).join('') + '</g>'; };
  var sacArka = function (c, don) {
    var f = 'url(#' + c.id + 's)', t = c.sacTip;
    if (t === 'ortu' || t === 'kel' || !c.kadin) return t === 'kivircik' ? topla([[-33, -304, 12], [33, -304, 12]], f) : '';
    if (c.cocuk) return '<circle cx="-38" cy="-300" r="12" fill="' + f + '"/><circle cx="38" cy="-300" r="12" fill="' + f + '"/><circle cx="-30" cy="-304" r="3.5" fill="#E5544A"/><circle cx="30" cy="-304" r="3.5" fill="#E5544A"/>';
    if (t === 'topuz') return '<circle cx="0" cy="-338" r="14" fill="' + f + '"/><path d="M-9 -343 q9 -6 18 0" stroke="#fff" stroke-width="1.8" fill="none" opacity=".3"/>';
    if (t === 'kuyruk') return '<path d="M24 -318 C52 -314 54 -274 42 -240 C38 -232 28 -234 28 -242 C36 -268 32 -292 20 -304 Z" fill="' + f + '"/>';
    if (t === 'kivircik') return topla([[-36, -300, 14], [36, -300, 14], [-37, -278, 13], [37, -278, 13], [-31, -258, 12], [31, -258, 12]], f);
    var y = t === 'uzun' ? -206 : t === 'kut' ? -254 : -232;
    if (don) return '<path d="M2 -338 C-40 -342 -40 -300 -38 -268 C-37 ' + (y - 6) + ' -30 ' + (y + 4) + ' -14 ' + (y + 4) + ' C2 ' + (y + 4) + ' 6 ' + (y - 8) + ' 4 -262 L16 -300 Z" fill="' + f + '"/>'; return '<path d="M-38 -304 C-47 -276 -46 ' + (y + 14) + ' -36 ' + y + ' C-20 ' + (y + 7) + ' 20 ' + (y + 7) + ' 36 ' + y + ' C46 ' + (y + 14) + ' 47 -276 38 -304 Z" fill="' + f + '"/>';
  };
  /* yüzün iki yanından omuza düşen tutamlar */
  var tutam = function (c, f, don) { if (don) return ''; var y = c.sacTip === 'uzun' ? -212 : -238; return '<path d="M-37 -300 C-46 -276 -45 ' + (y + 16) + ' -33 ' + y + ' C-27 ' + (y - 2) + ' -23 ' + (y - 10) + ' -24 ' + (y - 16) + ' C-30 -268 -30 -286 -28 -306 Z M37 -300 C46 -276 45 ' + (y + 16) + ' 33 ' + y + ' C27 ' + (y - 2) + ' 23 ' + (y - 10) + ' 24 ' + (y - 16) + ' C30 -268 30 -286 28 -306 Z" fill="' + f + '"/>'; };
  var sacOn = function (c, don) {
    var f = 'url(#' + c.id + 's)', t = c.sacTip, par = '<path d="M-15 -331 C-5 -337 9 -337 19 -330" stroke="' + ton(c.sac, .4) + '" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".6"/>';
    if (t === 'ortu') return '<path fill-rule="evenodd" d="M-39 -292 C-46 -360 46 -360 39 -292 C41 -262 36 -246 27 -238 C12 -230 -12 -230 -27 -238 C-36 -246 -41 -262 -39 -292 Z M-28.5 -290 C-28 -262 -14 -257 0 -257 C14 -257 28 -262 28.5 -290 C28 -312 16 -322 0 -322 C-16 -322 -28 -312 -28.5 -290 Z" fill="' + c.ortu + '" stroke="' + ton(c.ortu, -.3) + '" stroke-width="1.3"/><path d="M-30 -318 C-14 -334 16 -334 31 -316 M-34 -262 C-24 -246 -8 -242 6 -242 M32 -270 C28 -250 18 -243 10 -240" stroke="' + ton(c.ortu, -.22) + '" stroke-width="1.8" fill="none" opacity=".7"/><circle cx="25" cy="-255" r="2.6" fill="#E8C36A"/>';
    if (t === 'bandana') return '<path d="M-36 -298 C-42 -354 42 -354 36 -298 C22 -310 -22 -310 -36 -298 Z" fill="' + c.ortu + '" stroke="' + ton(c.ortu, -.3) + '" stroke-width="1.2"/><g fill="#fff" opacity=".6"><circle cx="-16" cy="-318" r="2.4"/><circle cx="2" cy="-324" r="2.4"/><circle cx="19" cy="-316" r="2.4"/></g>';
    if (t === 'kel') return '<path d="M-34 -300 C-35 -312 -31 -320 -27 -322 L-26 -296 Z M34 -300 C35 -312 31 -320 27 -322 L26 -296 Z" fill="' + f + '"/><ellipse cx="-9" cy="-320" rx="9" ry="4" fill="#fff" opacity=".3"/>';
    if (t === 'seyrek') return '<path d="M-34 -300 C-34 -316 -26 -326 -14 -330 M14 -330 C26 -326 34 -316 34 -300" stroke="' + f + '" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M-16 -330 C-6 -335 6 -335 16 -330 C8 -326 -8 -326 -16 -330 Z" fill="' + f + '"/><ellipse cx="-8" cy="-321" rx="9" ry="3.6" fill="#fff" opacity=".24"/>';
    if (t === 'kivircik') return topla([[-27, -318, 12], [-13, -328, 13], [4, -331, 13], [20, -326, 12], [31, -312, 10], [-34, -304, 9]], f);
    if (c.kadin) return t === 'topuz' || t === 'kuyruk' ? '<path d="M-35 -294 C-41 -353 41 -353 35 -294 C31 -314 14 -323 0 -323 C-14 -323 -31 -314 -35 -294 Z" fill="' + f + '"/>' + par : t === 'kut' ? '<path d="M-37 -290 C-42 -355 42 -355 37 -290 C34 -300 32 -306 28 -311 C12 -306 -14 -306 -28 -311 C-32 -306 -34 -300 -37 -290 Z" fill="' + f + '"/>' + par : '<path d="M-37 -290 C-42 -355 42 -355 37 -290 C33 -314 12 -324 -6 -316 C-18 -312 -31 -306 -37 -290 Z" fill="' + f + '"/>' + par + (c.cocuk ? '' : tutam(c, f, don));
    if (t === 'yan') return '<path d="M-35 -297 C-40 -336 -14 -346 8 -343 C30 -340 40 -324 35 -297 C32 -310 28 -316 20 -320 C4 -312 -16 -312 -27 -316 C-32 -311 -34 -305 -35 -297 Z" fill="' + f + '"/>' + par;
    if (t === 'kabarik') return '<path d="M-36 -298 C-42 -330 -26 -346 -10 -344 C0 -352 22 -348 28 -338 C40 -332 40 -314 35 -298 C31 -312 22 -318 12 -316 C2 -322 -12 -320 -20 -314 C-29 -312 -33 -306 -36 -298 Z" fill="' + f + '"/>' + par;
    return '<path d="M-35 -298 C-41 -352 41 -352 35 -298 C30 -314 14 -318 0 -316 C-14 -318 -30 -314 -35 -298 Z" fill="' + f + '"/>' + par;
  };
  /* don: yüzün döndüğü miktar (0 önden, ~7 yürürken bize dönük üç çeyrek) */
  var basCiz = function (o, c, ifade, don) {
    var t = 'url(#' + c.id + 't)', tk = c.tenK, s = '<g class="bas">', kapali = c.sacTip === 'ortu', gy = -292;
    if (don) s += '<g transform="translate(' + (-don * .9) + ' 0)">' + sacArka(c, true) + '</g>';
    if (!kapali) { s += (don ? '' : '<ellipse cx="33" cy="-291" rx="6" ry="9" fill="' + t + '"/><path d="M34 -296 q2 5 -1 9" stroke="' + tk + '" stroke-width="1.6" fill="none" opacity=".7"/>') + '<ellipse cx="' + (-33 + don * .9) + '" cy="-291" rx="6" ry="9" fill="' + t + '"/>' + (don ? '' : '<path d="M-34 -296 q-2 5 1 9" stroke="' + tk + '" stroke-width="1.6" fill="none" opacity=".7"/>'); if (c.kadin && !c.cocuk && c.meslek !== 'doktor' && c.meslek !== 'cerrah') s += '<circle cx="' + (-33 + don * .9) + '" cy="-281" r="2.4" fill="#E8B53A"/>' + (don ? '' : '<circle cx="33" cy="-281" r="2.4" fill="#E8B53A"/>'); if (o.cihaz) s += '<path d="M' + (-37 + don * .9) + ' -300 q-7 5 -3 14 q3 5 6 1" stroke="#2F6BFF" stroke-width="4" fill="none" stroke-linecap="round"/>' + (don ? '' : '<path d="M37 -300 q7 5 3 14 q-3 5 -6 1" stroke="#2F6BFF" stroke-width="4" fill="none" stroke-linecap="round"/>'); }
    s += '<path d="M-33 -298 C-33 -324 -18 -332 0 -332 C18 -332 33 -324 33 -298 C33 -274 20 -257 ' + (don ? 5 : 0) + ' -257 C' + (don ? -16 : -20) + ' -257 -33 -274 -33 -298 Z" fill="' + t + '" stroke="' + KONTUR + '" stroke-width="1.2" stroke-opacity=".28"/>';
    if (don && !kapali) s += '<ellipse cx="' + (-33 + don * 1.6) + '" cy="-291" rx="5.6" ry="8.6" fill="' + t + '" stroke="' + tk + '" stroke-width="1"/><path d="M' + (-35 + don * 1.6) + ' -295 q-2 4 1 8" stroke="' + tk + '" stroke-width="1.4" fill="none" opacity=".7"/>';
    var y = '';
    if (c.yasli) y += '<path d="M-14 -318 q14 -4 28 0 M-10 -312 q10 -3 20 0" stroke="' + tk + '" stroke-width="1.4" fill="none" opacity=".6"/><path d="M-13 -283 q-5 8 -1 14 M13 -283 q5 8 1 14" stroke="' + tk + '" stroke-width="1.4" fill="none" opacity=".6"/>';
    if (o.sakal && !c.kadin) y += (don ? '<g transform="translate(-3.4 0) scale(.93 1)">' : '<g>') + '<path d="M-32 -290 C-32 -266 -18 -254 0 -254 C18 -254 32 -266 32 -290 C28 -276 20 -276 12 -279 C6 -276 -6 -276 -12 -279 C-20 -276 -28 -276 -32 -290 Z" fill="url(#' + c.id + 's)" opacity=".94"/><path d="M-13 -277 Q0 -284 13 -277 Q6 -275 0 -277 Q-6 -275 -13 -277 Z" fill="url(#' + c.id + 's)"/></g>';
    if (ifade === 'uyku') y += '<path d="M-19 ' + gy + ' q7 5 14 0 M5 ' + gy + ' q7 5 14 0" stroke="#0D1838" stroke-width="2.6" fill="none" stroke-linecap="round"/>'; else y += gozler(gy, irisOf(o), c.kadin, c.yasli);
    if (o.gozluk) y += '<g fill="rgba(200,228,255,.18)" stroke="' + (c.h % 2 ? '#2E3A5C' : '#6E3B2A') + '" stroke-width="2"><rect x="-22" y="' + (gy - 8) + '" width="19" height="15" rx="' + (c.h % 3 ? 6 : 7.5) + '"/><rect x="3" y="' + (gy - 8) + '" width="19" height="15" rx="' + (c.h % 3 ? 6 : 7.5) + '"/><path d="M-3 ' + (gy - 2) + ' h6 M-22 ' + (gy - 3) + ' l-9 -2 M22 ' + (gy - 3) + ' l' + (don ? 3 : 9) + ' -2" fill="none"/></g>';
    y += '<path d="M' + (don ? 1 : 0) + ' -287 q' + (don ? '6 7 0 10' : '-3.5 8 1 10') + '" stroke="' + tk + '" stroke-width="2" fill="none" stroke-linecap="round"/>';
    y += '<ellipse cx="-21" cy="-279" rx="6" ry="3.4" fill="#F08A8A" opacity=".38"/><ellipse cx="21" cy="-279" rx="' + (don ? 4.4 : 6) + '" ry="3.4" fill="#F08A8A" opacity=".38"/>';
    if (c.yasli && !c.kadin && !o.sakal) y += '<path d="M-13 -278 Q0 -285 13 -278 Q6 -276 0 -278 Q-6 -276 -13 -278 Z" fill="' + c.sac + '" stroke="' + ton(c.sac, -.3) + '" stroke-width=".8"/>';
    if (ifade === 'uyku') y += KAS('M-20 -304 q8 -4 14 -1 M20 -304 q-8 -4 -14 -1') + '<path class="mouth" d="M-6 -272 h12" stroke="#7A2E22" stroke-width="3" fill="none" stroke-linecap="round"/>';
    else Object.keys(YUZ).forEach(function (n) { y += '<g data-yz="' + n + '"' + (n === (YUZ[ifade] ? ifade : 'normal') ? '' : ' display="none"') + '>' + YUZ[n] + '</g>'; });
    if (o.maske && c.meslek) y += '<path d="M-27 -286 C-10 -291 10 -291 27 -286 L25 -268 C18 -256 -18 -256 -25 -268 Z" fill="' + o.maske + '"/><path d="M-24 -279 h48 M-23 -272 h46" stroke="#fff" stroke-width="1.4" opacity=".45"/><path d="M-26 -284 L-33 -291 M26 -284 L33 -291" stroke="#fff" stroke-width="1.6"/>';
    s += '<g' + (don ? ' transform="translate(' + don + ' 0)"' : '') + '>' + y + '</g>';
    s += o.bone ? '<path d="M-37 -304 C-41 -358 41 -358 37 -304 C20 -314 -20 -314 -37 -304 Z" fill="' + o.bone + '" stroke="' + ton(o.bone, -.25) + '" stroke-width="1.2"/><path d="M-26 -326 C-12 -334 12 -334 26 -326" stroke="#fff" stroke-width="2" fill="none" opacity=".35"/>' : c.meslek === 'guvenlik' ? '<path d="M-37 -312 C-40 -346 40 -346 37 -312 Z" fill="' + c.ust + '" stroke="' + c.ustK + '" stroke-width="1.2"/><path d="M-37 -313 h74 l' + (don ? 14 : 4) + ' 9 C20 -308 -20 -308 -40 -304 Z" fill="#14161C"/><circle cx="' + (don || 0) + '" cy="-326" r="5" fill="#E8C36A"/>' : sacOn(c, don);
    return s + '</g>';
  };

  var MESLEK = { doktor: {}, eczaci: {}, hemsire: { ust: '#4E8FC8', kisa: 1 }, bakici: { ust: '#3E8E7E', kisa: 1, eldiven: '#9CCDEB' }, cerrah: { ust: '#3E8E7E', kisa: 1, eldiven: '#CFE3F2' }, fizyo: { ust: '#2E7D6B', kisa: 1, pan: '#2A3248' }, guvenlik: { ust: '#2B3B5E', pan: '#1D2438' }, temizlik: { ust: '#6FA9B8', kisa: 1, eldiven: '#F2C94C' } };
  var ORTU = ['#7A5BA8', '#2F7F9E', '#A8566B', '#4E7A4A', '#8A6A3A', '#3A4E7A'];
  var kisi = function (o) {
    /* ayakta / oturan figür; ayaklar (0,0). Yeni alanlar: meslek, sacTip, giysi, sakal, gozluk, baston, tekerlekli, aski (kol askısı), sargi (ayak), cihaz (işitme), iten */
    cssKoy(); o = o || {};
    var g = o.gorunum || 'yetiskin', k = o.cins === 'K', cocuk = g === 'cocuk', yasli = g === 'yasli', sc = cocuk ? (o.yas && parseFloat(o.yas) < 7 ? 0.58 : 0.72) : g === 'genc' ? 0.95 : 1;
    var m = o.meslek || (o.rol === 'mentor' ? (o.bone ? 'cerrah' : 'doktor') : null), M = m && MESLEK[m] || {}, otur = o.poz === 'otur', ifade = o.ifade || 'normal', h = hash((o.ad || '') + (o.sac || '') + (o.kiyafet || '') + (o.cins || '') + (o.yas || ''));
    var ten = o.ten || TEN[0], sac = o.sac || (yasli ? '#C9C4BA' : k ? '#5A3A22' : '#2E241C'), ust = m ? (o.ic || o.kiyafet || M.ust || '#3E9A86') : (o.kiyafet || (k ? '#C8573A' : '#4E7AA8'));
    if (o.giysi === 'onluk') ust = '#B9D6EA';
    var id = 'kq' + (++KQ), pan = m ? (M.pan || ton(ust, -.3)) : o.giysi === 'onluk' ? '#D9E4EE' : (o.alt || '#2E3A5C');
    var c = { id: id, h: h, kadin: k, cocuk: cocuk, yasli: yasli, ten: ten, tenK: ton(ten, -.2), sac: sac, ust: ust, ustK: ton(ust, -.3), pan: pan, meslek: m, vurgu: o.ic || '#2E9C86', giysi: m ? '' : (o.giysi || ''), eldiven: M.eldiven || null, ortu: o.ortu || ORTU[h % ORTU.length], iten: !!o.iten, beyaz: m === 'doktor' || m === 'eczaci' };
    c.sacTip = o.sacTip || (k ? (m === 'hemsire' || m === 'cerrah' ? 'topuz' : yasli ? 'kut' : '') : yasli ? 'seyrek' : 'kisa');
    var beyaz = m === 'doktor' || m === 'eczaci'; c.kol = beyaz ? '#FFFFFF' : ust; c.kolKoyu = beyaz ? '#E6EBF2' : ton(ust, -.2); c.kolK = beyaz ? '#CDD6E2' : c.ustK; c.kisaKol = !!M.kisa || o.giysi === 'onluk' || (!m && !o.giysi && (cocuk || h % 5 === 0)); c.manset = c.giysi === 'gomlek' ? ton(ust, .3) : beyaz ? '#E4EAF2' : null;
    var acikAyk = m && m !== 'guvenlik'; c.ayk = acikAyk ? '#FFFFFF' : cocuk || g === 'genc' ? ['#E5544A', '#2F6BFF', '#F1F4FA'][h % 3] : k && h % 2 ? '#7A3E36' : '#1D2438'; c.aykK = acikAyk || c.ayk === '#F1F4FA' ? '#B8C2D0' : ton(c.ayk, -.4); c.taban = !m && (cocuk || g === 'genc') ? '#FFFFFF' : null;
    var s = '<g class="kisi ' + (o.cls || '') + '" transform="translate(' + o.x + ' ' + o.y + ') scale(' + (o.flip ? -sc : sc) + ' ' + sc + ')">' + gradyan(id, ten, sac, ust, pan, beyaz);
    s += '<ellipse cx="' + (otur ? 26 : 0) + '" cy="0" rx="' + (otur ? 70 : 54) + '" ry="9" fill="#0D1838" opacity=".12"/><g class="k2-on">' + (c.kadin || c.sacTip === 'kivircik' ? sacArka(c) : '');
    if (otur && o.tekerlekli) s += tekerlekli(false);
    if (otur) s += bacakOtur(c, o.tekerlekli); else s += '<path d="M-15 -140 H15 L4 -112 H-4 Z" fill="' + ton(pan, -.2) + '"/>' + bacakOn(-17, -1, c) + bacakOn(17, 1, c);
    if (o.sargi) s += otur ? '<path d="M64 -44 L88 -44 L87 -8 L64 -8 Z M62 -17 h36 q6 8 2 18 h-40 z" fill="#F7F3EA" stroke="#CFC6B5" stroke-width="1.2"/><path d="M64 -36 l24 5 M64 -27 l24 5 M64 -18 l24 5" stroke="#CFC6B5" stroke-width="1.4"/>' : '<path d="M4 -46 L30 -46 L29 -4 L5 -4 Z" fill="#F7F3EA" stroke="#CFC6B5" stroke-width="1.2"/><path d="M4 -38 l26 5 M4 -28 l26 5 M4 -18 l26 5" stroke="#CFC6B5" stroke-width="1.4"/>';
    if (o.tekerlekli && otur) s += '<g class="tk-on">' + tekerlekli(true) + '</g>';
    s += '<g class="breath">' + govdeOn(o, c) + '</g>';
    var dosya = o.dosya !== false && m === 'doktor' && !otur && !o.selam;
    s += '<g class="kolL">' + (o.aski ? '<path d="M-20 -250 L26 -176 M20 -250 L-50 -190" stroke="#6E8FB0" stroke-width="5" fill="none"/>' : '') + kolTam(o.aski ? KOL.aski : otur ? KOL.oturL : KOL.L, c) + (o.aski ? '<path d="M-58 -204 C-60 -178 -40 -170 6 -172 L8 -196 C-20 -196 -40 -200 -58 -204 Z" fill="#8FB0CE" stroke="#5E7FA0" stroke-width="1.4"/>' : '') + '</g>';
    if (o.baston && !otur) s += '<path d="M76 -146 V-3 M76 -146 C76 -162 58 -162 58 -150" stroke="#7A4A2A" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M76 -6 v3" stroke="#2A2E3E" stroke-width="9" stroke-linecap="round"/>';
    s += '<g class="kolR"><g class="k2-r">' + (dosya ? '<g transform="rotate(-9 34 -176)"><rect x="8" y="-214" width="44" height="58" rx="4" fill="#C7A27A" stroke="#6E5236" stroke-width="1.8"/><rect x="13" y="-207" width="34" height="46" rx="1.5" fill="#fff"/><path d="M18 -196 h24 M18 -187 h24 M18 -178 h16" stroke="#9AA6B8" stroke-width="2.4"/><rect x="22" y="-219" width="16" height="9" rx="2.5" fill="#8D98A8"/></g>' : '') + kolTam(dosya ? KOL.dosya : otur ? KOL.oturR : o.baston ? KOL.baston : KOL.R, c) + '</g>';
    if (o.el !== false && !o.maskeli) { var sk = kolSeg({ 0: [44, -232], 1: [72, -206], 2: [74, -252], acik: true }, c); s += '<g class="k2-selam">' + eklem(72, -206, 'k2-el', sk.alt) + sk.ust + '</g>'; }
    s += '</g>';
    if (o.baston && otur) s += '<path d="M96 -150 V-3 M96 -150 C96 -166 78 -166 78 -154" stroke="#7A4A2A" stroke-width="6" fill="none" stroke-linecap="round"/>';
    if (c.sacTip !== 'ortu') s += '<rect x="-9.5" y="-266" width="19" height="22" rx="4" fill="url(#' + id + 't)"/><path d="M-9.5 -254 q9.5 6 19 0" stroke="' + c.tenK + '" stroke-width="2" fill="none" opacity=".55"/>';
    s += basCiz(o, c, ifade, 0) + '</g>';
    if (!otur && o.yan !== false) {
      s += '<g class="k2-yan" aria-hidden="true"><g class="y-yay">' + kolYan(c, true) + '</g>' + bacakYan(c, true) + bacakYan(c, false);
      s += '<g class="y-yay">' + govdeYan(o, c) + (c.sacTip !== 'ortu' ? '<path d="M-8 -268 L-8 -247 Q2 -242 11 -247 L11 -268 Z" fill="' + c.tenK + '"/>' : '') + '<g transform="translate(3 0)">' + basCiz(o, c, ifade, 7) + '</g>' + (o.baston ? '<path d="M44 -146 V-3 M44 -146 C44 -162 28 -162 28 -150" stroke="#7A4A2A" stroke-width="6" fill="none" stroke-linecap="round"/>' : '') + kolYan(c, false) + '</g></g>';
    }
    return s + '</g>';
  };
  /* senaryo → görünüş. Elle verilenler yakınmayla uyumlu (diz protezi: baston, inme: tekerlekli sandalye, kemoterapi: bandana);
     geri kalan saç, gözlük, sakal ve giysi senaryo kimliğinden türer: aynı hasta her yerde aynı görünür. Senaryonun kendi alanları her zaman önceliklidir. */
  var GORUNUS = {
    'fz-kalca': { baston: 1, sacTip: 'ortu', giysi: 'hirka' }, 'fz-tda': { baston: 1, giysi: 'hirka' }, 'fz-omuz-yirtik': { aski: 1, giysi: 'gomlek' }, 'fz-omuz-inst': { aski: 1 }, 'fz-ayak': { sargi: 1, giysi: 'kapson', sacTip: 'kuyruk' }, 'fz-asil': { tekerlekli: 1 }, 'fz-ocb': { sargi: 0, sacTip: 'kuyruk', giysi: 'kapson' },
    'dkt-afazi': { tekerlekli: 1, giysi: 'hirka' }, 'dkt-pd': { baston: 1, giysi: 'hirka', sacTip: 'topuz' }, 'dkt-kerem': { cihaz: 1 }, 'dyt-e-peg': { tekerlekli: 1, giysi: 'hirka' }, 'dyt-v-onko': { sacTip: 'bandana', giysi: 'hirka' }, 'ody-v-ototoks': { sacTip: 'bandana', giysi: 'hirka' }, 'dyt-v-hd': { giysi: 'gomlek' },
    'ecz-varfarin': { baston: 1, giysi: 'hirka' }, 'ecz-serotonin': { sacTip: 'ortu', giysi: 'hirka' }, 'dyt-v-kbh': { sacTip: 'ortu', giysi: 'hirka' }, 'ak-kas-ka-osteoporoz': { sacTip: 'ortu', giysi: 'hirka', baston: 1 }, 'ak-kas-ka-oa': { sacTip: 'ortu', giysi: 'hirka', baston: 1 }, 'ak-kas-ka-rotator': { sacTip: 'topuz', giysi: 'hirka' }, 'fz-karpal': { sacTip: 'ortu', giysi: 'gomlek' }, 'ak-kv-kv-pah': { baston: 1, giysi: 'gomlek' }
  };
  var cesit = function (sen, h, ek) {
    var g = h.gorunum || 'yetiskin', sid = String(sen && sen.id || '').replace(/-taburcu$/, ''), H = hash(sid + (ek || '')), n = function (k) { H = (H * 131 + 71) % 9973; return H % k; }, yas = parseFloat(h.yas) || (g === 'yasli' ? 70 : 40), v = {};
    if (g === 'cocuk') { v.sacTip = h.cins === 'K' ? '' : ['kisa', 'kivircik', 'kabarik'][n(3)]; v.giysi = ['', 'kapson', ''][n(3)]; }
    else if (h.cins === 'K') { v.sacTip = g === 'yasli' ? ['kut', 'topuz', 'kivircik', 'ortu'][n(4)] : ['', 'uzun', 'kut', 'kuyruk', 'kivircik', 'topuz', 'ortu'][n(7)]; v.giysi = g === 'yasli' ? ['hirka', 'gomlek'][n(2)] : ['', 'gomlek', 'hirka', g === 'genc' ? 'kapson' : ''][n(4)]; }
    else { v.sacTip = g === 'yasli' ? ['seyrek', 'kel', 'kisa'][n(3)] : ['kisa', 'yan', 'kivircik', 'kabarik', yas > 42 ? 'kel' : 'yan'][n(5)]; v.giysi = g === 'yasli' ? ['hirka', 'gomlek'][n(2)] : ['', 'gomlek', g === 'genc' ? 'kapson' : 'gomlek'][n(3)]; v.sakal = yas >= 24 && n(10) < 4 ? 1 : 0; }
    if (g !== 'cocuk') v.gozluk = n(10) < (g === 'yasli' ? 6 : 3) ? 1 : 0;
    if (!h.ten) v.ten = TEN[[0, 0, 1, 1, 2, 0][n(6)]];
    return Object.assign(v, ek ? null : GORUNUS[sid], h);
  };
  /* bir grubu yürütür: el = "yuruyor" sınıfı alacak öğe; hız adım boyuyla eşleşir, ayak yerde kaymaz */
  var ADIM = 216;
  var yurut = function (el, x0, x1, sc, a, son) {
    var ms = Math.abs(x1 - x0) / (ADIM * sc / a) * 1000; el.style.setProperty('--a', a + 's'); el.style.transition = 'none'; el.style.transform = 'translateX(' + x0 + 'px)'; void el.getBoundingClientRect(); el.classList.add('yuruyor');
    el.style.transition = 'transform ' + Math.round(ms) + 'ms linear'; el.style.transform = 'translateX(' + x1 + 'px)';
    return setTimeout(function () { el.classList.remove('yuruyor'); if (son) son(); }, ms);
  };
  /* yatan hasta (yan görünüş): baş solda, beden çarşaf altında */
  var yatan = function (o) {
    var ten = o.ten || TEN[0], sac = o.sac || '#5A3A22', sc = o.gorunum === 'cocuk' ? 0.75 : 1, id = 'kq' + (++KQ), ortu = o.ortu || '#9CC6E8', tenK = ton(ten, -.2);
    var s = '<g class="kisi" transform="translate(' + o.x + ' ' + o.y + ') scale(' + sc + ')">' + gradyan(id, ten, sac, ortu, '#2E3A5C', false);
    s += '<ellipse cx="0" cy="-6" rx="46" ry="16" fill="#FFFFFF" stroke="#DCE2EC" stroke-width="2"/><path d="M-36 -2 q36 10 72 0" stroke="#DCE2EC" stroke-width="2" fill="none"/>';                 /* yastık */
    s += '<ellipse cx="6" cy="-26" rx="30" ry="27" fill="url(#' + id + 't)" stroke="' + KONTUR + '" stroke-width="1.1" stroke-opacity=".28"/><ellipse cx="-2" cy="-24" rx="6" ry="8" fill="url(#' + id + 't)" stroke="' + tenK + '" stroke-width="1.2"/>';
    s += '<path d="M-22 -36 C-18 -62 26 -64 34 -40 C20 -50 0 -50 -22 -36 Z" fill="url(#' + id + 's)"/><path d="M-6 -54 C6 -58 18 -56 26 -48" stroke="' + ton(sac, .4) + '" stroke-width="2" fill="none" opacity=".7" stroke-linecap="round"/>';
    s += '<path d="M33 -30 q6 4 2 9" stroke="' + tenK + '" stroke-width="2" fill="none" stroke-linecap="round"/>';
    s += (o.ifade === 'uyku' || o.uyutuldu) ? '<path d="M14 -30 q6 4 12 0" stroke="#0D1838" stroke-width="2.4" fill="none" stroke-linecap="round"/>' :
      '<g class="blink"><ellipse cx="20" cy="-30" rx="4.2" ry="4.8" fill="#fff" stroke="' + KONTUR + '" stroke-width=".7" stroke-opacity=".35"/><g class="bebek"><circle cx="21" cy="-29.6" r="2.8" fill="' + irisOf(o) + '"/><circle cx="21" cy="-29.6" r="1.4" fill="#0D1838"/><circle cx="22" cy="-30.8" r=".9" fill="#fff"/></g><path d="M15.6 -32 Q20 -36.6 24.4 -32" stroke="#0D1838" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>';
    s += '<ellipse cx="22" cy="-18" rx="5" ry="3" fill="#F08A8A" opacity=".35"/>';
    if (o.ifade === 'uyku' || o.uyutuldu) s += YUZY.normal;
    else { var yi = YUZY[o.ifade] ? o.ifade : 'normal'; Object.keys(YUZY).forEach(function (y) { s += '<g data-yz="' + y + '"' + (y === yi ? '' : ' display="none"') + '>' + YUZY[y] + '</g>'; }); }
    if (o.ng) s += '<path d="M34 -24 C46 -22 48 -8 60 2 C90 24 120 40 150 40" stroke="#E7B14A" stroke-width="3" fill="none"/>';
    if (o.maske) s += '<path d="M20 -20 h22 v14 h-22z" fill="#9FD8D0" opacity=".8"/>';
    s += '<g class="breath"><path d="M36 -12 C60 -50 120 -46 170 -40 L420 -36 C440 -36 446 -6 430 0 L36 0 Z" fill="url(#' + id + 'k)" stroke="' + ton(ortu, -.25) + '" stroke-width="1.4"/><path d="M60 -30 C120 -38 260 -34 420 -30" stroke="rgba(255,255,255,.55)" stroke-width="3" fill="none"/><path d="M150 -10 C200 -18 260 -16 320 -8 M240 -4 C300 -12 360 -12 410 -6" stroke="' + ton(ortu, -.3) + '" stroke-width="1.6" fill="none" opacity=".4"/></g>';
    if (o.kol !== false) s += kolCiz('M120 -20 C150 -10 190 -10 220 -16', 12, ten, ton(ten, -.22));
    s += '</g>';
    return s;
  };

  /* ----------------------------- odalar ----------------------------- */
  var duvar = function (c1, c2) { return '<defs><linearGradient id="axk-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient><linearGradient id="axk-f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CDBFA6"/><stop offset="1" stop-color="#B8A88C"/></linearGradient></defs><rect width="1000" height="430" fill="url(#axk-w)"/><rect y="430" width="1000" height="130" fill="url(#axk-f)"/><rect y="424" width="1000" height="8" fill="#A8977A"/>'; };
  var pencere = function (x, y) { return '<g><rect x="' + x + '" y="' + y + '" width="170" height="130" rx="6" fill="#BFE0F5" stroke="#FFFFFF" stroke-width="10"/><circle class="lamp" cx="' + (x + 120) + '" cy="' + (y + 40) + '" r="18" fill="#FFE7A0"/><path d="M' + (x + 10) + ' ' + (y + 112) + ' q40 -40 80 -10 q30 -26 70 4 v14 h-150z" fill="#9CC79A"/><path d="M' + (x + 85) + ' ' + y + ' v130 M' + x + ' ' + (y + 65) + ' h170" stroke="#FFFFFF" stroke-width="6"/></g>'; };
  var saat = function (x, y) { return '<g><circle cx="' + x + '" cy="' + y + '" r="24" fill="#fff" stroke="#2E3A5C" stroke-width="4"/><path d="M' + x + ' ' + y + ' v-14 M' + x + ' ' + y + ' h10" stroke="#2E3A5C" stroke-width="3" stroke-linecap="round"/></g>'; };
  var bitki = function (x, y) { return '<g class="sway"><path d="M' + x + ' ' + (y - 40) + ' c-30 -30 -40 -70 -10 -90 c10 30 14 60 10 90 m0 0 c20 -40 50 -60 70 -50 c-10 30 -40 46 -70 50 m0 0 c-8 -40 6 -80 40 -100 c4 40 -14 76 -40 100" fill="#5E8F4A"/></g><path d="M' + (x - 26) + ' ' + (y - 42) + ' h52 l-8 42 h-36z" fill="#C9734B"/>'; };
  var kapi = function (x) { return '<g><rect x="' + x + '" y="230" width="110" height="196" rx="4" fill="#C7A27A" stroke="#9A7650" stroke-width="4"/><rect x="' + (x + 14) + '" y="246" width="82" height="70" rx="3" fill="#D9BC98"/><circle cx="' + (x + 92) + '" cy="336" r="6" fill="#6E4A26"/></g>'; };
  var masa = function (x, y, ekran) {
    return '<g><rect x="' + x + '" y="' + y + '" width="250" height="16" rx="4" fill="#8A6A4A"/><rect x="' + (x + 10) + '" y="' + (y + 16) + '" width="14" height="' + (426 - y - 16) + '" fill="#6E5236"/><rect x="' + (x + 226) + '" y="' + (y + 16) + '" width="14" height="' + (426 - y - 16) + '" fill="#6E5236"/>' +
      (ekran !== false ? '<rect x="' + (x + 140) + '" y="' + (y - 86) + '" width="96" height="66" rx="6" fill="#1D2438"/><rect x="' + (x + 146) + '" y="' + (y - 80) + '" width="84" height="54" rx="3" fill="#2F6BFF" opacity=".85"/><path d="M' + (x + 152) + ' ' + (y - 60) + ' h40 M' + (x + 152) + ' ' + (y - 48) + ' h60 M' + (x + 152) + ' ' + (y - 36) + ' h30" stroke="#DCE6FF" stroke-width="4" stroke-linecap="round"/><rect x="' + (x + 182) + '" y="' + (y - 20) + '" width="12" height="20" fill="#1D2438"/>' : '') +
      '<rect x="' + (x + 30) + '" y="' + (y - 10) + '" width="60" height="10" rx="2" fill="#F3EFE6"/><rect x="' + (x + 36) + '" y="' + (y - 16) + '" width="50" height="6" rx="2" fill="#FFFFFF"/></g>';
  };
  var sandalye = function (x, y) { return '<g><rect x="' + (x - 54) + '" y="' + (y - 236) + '" width="14" height="124" rx="6" fill="#4E5E86"/><rect x="' + (x - 54) + '" y="' + (y - 118) + '" width="110" height="12" rx="5" fill="#4E5E86"/><rect x="' + (x - 48) + '" y="' + (y - 106) + '" width="8" height="106" fill="#3A4566"/><rect x="' + (x + 42) + '" y="' + (y - 106) + '" width="8" height="106" fill="#3A4566"/></g>'; };
  var monitor = function (x, y, id) {
    return '<g id="' + id + '"><rect class="mon-dis" x="' + x + '" y="' + y + '" width="190" height="122" rx="10" fill="#1D2438" stroke="#38425C" stroke-width="4"/><rect x="' + (x + 8) + '" y="' + (y + 8) + '" width="174" height="106" rx="4" fill="#0B1222"/>' +
      '<path class="mon-ekg" data-x="' + (x + 12) + '" data-y="' + (y + 34) + '" d="M' + (x + 12) + ' ' + (y + 34) + ' h166" stroke="#4BE08A" stroke-width="2.2" fill="none" stroke-linejoin="round"/>' +
      '<path class="mon-ple" data-x="' + (x + 12) + '" data-y="' + (y + 64) + '" d="M' + (x + 12) + ' ' + (y + 64) + ' h166" stroke="#66C7FF" stroke-width="1.8" fill="none" stroke-linejoin="round"/>' +
      '<text class="mon-uyari" x="' + (x + 176) + '" y="' + (y + 20) + '" text-anchor="end" font-family="JetBrains Mono,monospace" font-size="10" font-weight="700" fill="#FF6B5A" display="none">⚠ ALARM</text>' +
      '<text x="' + (x + 14) + '" y="' + (y + 78) + '" font-family="JetBrains Mono,monospace" font-size="11" fill="#4BE08A">NABIZ</text><text data-v="nabiz" x="' + (x + 14) + '" y="' + (y + 104) + '" font-family="JetBrains Mono,monospace" font-size="24" font-weight="700" fill="#4BE08A">—</text>' +
      '<text x="' + (x + 74) + '" y="' + (y + 78) + '" font-family="JetBrains Mono,monospace" font-size="11" fill="#FFD45A">TA</text><text data-v="ta" x="' + (x + 74) + '" y="' + (y + 104) + '" font-family="JetBrains Mono,monospace" font-size="17" font-weight="700" fill="#FFD45A">—</text>' +
      '<text x="' + (x + 140) + '" y="' + (y + 78) + '" font-family="JetBrains Mono,monospace" font-size="11" fill="#66C7FF">SpO₂</text><text data-v="spo2" x="' + (x + 140) + '" y="' + (y + 104) + '" font-family="JetBrains Mono,monospace" font-size="20" font-weight="700" fill="#66C7FF">—</text></g>';
  };
  var serum = function (x, y) { return '<g><rect x="' + x + '" y="' + y + '" width="6" height="' + (426 - y) + '" fill="#9AA6BC"/><path d="M' + (x - 30) + ' ' + (y + 4) + ' h66" stroke="#9AA6BC" stroke-width="5"/><rect x="' + (x - 34) + '" y="' + (y + 10) + '" width="34" height="56" rx="8" fill="#E8F4FF" stroke="#9FB8D6" stroke-width="2"/><rect x="' + (x - 30) + '" y="' + (y + 34) + '" width="26" height="28" rx="5" fill="#BFE0F5"/><circle class="drip" cx="' + (x - 17) + '" cy="' + (y + 74) + '" r="3" fill="#7DB7E8"/><path d="M' + (x - 17) + ' ' + (y + 70) + ' C' + (x - 17) + ' ' + (y + 160) + ' ' + (x - 90) + ' ' + (y + 170) + ' ' + (x - 130) + ' ' + (y + 190) + '" stroke="#B9D4EE" stroke-width="3" fill="none"/></g>'; };
  var yatak = function (x, y, w) { return '<g><rect x="' + x + '" y="' + y + '" width="' + w + '" height="22" rx="8" fill="#F1F4FA" stroke="#C7CFDD" stroke-width="3"/><rect x="' + (x - 6) + '" y="' + (y - 60) + '" width="12" height="' + (426 - y + 60) + '" rx="5" fill="#9AA6BC"/><rect x="' + (x + w - 6) + '" y="' + (y - 30) + '" width="12" height="' + (426 - y + 30) + '" rx="5" fill="#9AA6BC"/><rect x="' + (x + 10) + '" y="' + (y + 22) + '" width="' + (w - 20) + '" height="10" fill="#C7CFDD"/><circle cx="' + (x + 30) + '" cy="420" r="8" fill="#38425C"/><circle cx="' + (x + w - 30) + '" cy="420" r="8" fill="#38425C"/></g>'; };
  var perde = function (x) { return '<g opacity=".9"><path d="M' + x + ' 40 h4 v380 h-4z" fill="#9AA6BC"/><path d="M' + (x + 4) + ' 46 c20 60 -10 120 14 190 c18 60 -8 120 10 180 h70 c-10 -60 14 -120 -4 -180 c-20 -70 10 -130 -10 -190z" fill="#A8D1C9"/></g>'; };
  var afis = function (x, y, ic) { return '<g><rect x="' + x + '" y="' + y + '" width="110" height="140" rx="4" fill="#FFFDF8" stroke="#CFC6B5" stroke-width="3"/>' + ic + '</g>'; };
  var insanAfis = function (x, y) { return afis(x, y, '<g transform="translate(' + (x + 55) + ' ' + (y + 20) + ')" fill="none" stroke="#C8573A" stroke-width="3"><circle cy="10" r="10"/><path d="M0 20 v50 M-26 34 h52 M0 70 l-18 44 M0 70 l18 44"/><path d="M-10 30 c6 10 14 10 20 0" stroke="#2F6BFF"/></g>'); };
  var tabakAfis = function (x, y) { return afis(x, y, '<g transform="translate(' + (x + 55) + ' ' + (y + 70) + ')"><circle r="42" fill="#fff" stroke="#2E3A5C" stroke-width="3"/><path d="M0 0 V-42 A42 42 0 0 1 36 21 Z" fill="#9CC79A"/><path d="M0 0 L36 21 A42 42 0 0 1 -36 21 Z" fill="#E7B14A"/><path d="M0 0 L-36 21 A42 42 0 0 1 0 -42 Z" fill="#D9472B"/></g><text x="' + (x + 55) + '" y="' + (y + 132) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#46506A" font-family="Instrument Sans,sans-serif">dengeli tabak</text>'); };
  var tarti = function (x) { return '<g id="axk-tarti"><rect x="' + x + '" y="406" width="110" height="20" rx="6" fill="#E4E9F2" stroke="#9AA6BC" stroke-width="3"/><rect x="' + (x + 30) + '" y="410" width="50" height="12" rx="3" fill="#1D2438"/><text data-v="kg" x="' + (x + 55) + '" y="420" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="10" fill="#4BE08A">0.0</text></g>'; };
  var boyolcer = function (x) { var s = '<g id="axk-boy"><rect x="' + x + '" y="110" width="22" height="316" fill="#F3EFE6" stroke="#CFC6B5" stroke-width="2"/>'; for (var i = 0; i < 15; i++) s += '<path d="M' + x + ' ' + (130 + i * 20) + ' h' + (i % 5 ? 8 : 14) + '" stroke="#6A7593" stroke-width="2"/>'; return s + '<rect data-v="kafa" x="' + (x - 6) + '" y="120" width="44" height="8" rx="3" fill="#2F6BFF"/></g>'; };

  var ODA = {
    poliklinik: function () { return duvar('#EEF2F2', '#DDE5E4') + pencere(420, 70) + saat(640, 70) + insanAfis(700, 110) + kapi(40) + perde(830) + masa(330, 300) + bitki(940, 426) + '<rect x="840" y="330" width="150" height="24" rx="6" fill="#F1F4FA" stroke="#C7CFDD" stroke-width="3"/><rect x="850" y="354" width="10" height="72" fill="#9AA6BC"/><rect x="970" y="354" width="10" height="72" fill="#9AA6BC"/>'; },
    diyet: function () { return duvar('#F7F0E2', '#ECE1CB') + pencere(420, 70) + saat(640, 70) + tabakAfis(700, 110) + kapi(40) + masa(330, 300) + boyolcer(880) + tarti(860) + bitki(960, 426) + '<g><rect x="200" y="170" width="120" height="10" fill="#8A6A4A"/><circle cx="220" cy="160" r="10" fill="#D9472B"/><circle cx="244" cy="160" r="10" fill="#E7B14A"/><rect x="262" y="146" width="18" height="24" rx="3" fill="#9CC79A"/><ellipse cx="300" cy="164" rx="14" ry="6" fill="#F3EFE6" stroke="#CFC6B5"/></g>'; },
    acil: function () { return duvar('#E6EEF3', '#D3DEE6') + perde(60) + '<rect x="610" y="70" width="140" height="40" rx="6" fill="#C7D3E0"/><circle cx="640" cy="90" r="8" fill="#2E8E5B"/><circle cx="670" cy="90" r="8" fill="#2F6BFF"/><circle cx="700" cy="90" r="8" fill="#E7B14A"/>' + monitor(770, 120, 'axk-mon') + serum(740, 150) + saat(520, 80); },
    ameliyathane: function () { return duvar('#D9EAE6', '#C3DAD5') + '<g class="lamp"><ellipse cx="500" cy="70" rx="120" ry="28" fill="#F3F7F7" stroke="#9AA6BC" stroke-width="4"/><ellipse cx="500" cy="76" rx="84" ry="16" fill="#FFF6D6"/><path d="M500 0 v42" stroke="#9AA6BC" stroke-width="8"/></g><path d="M380 90 L300 330 H700 L620 90 Z" fill="#FFF6D6" opacity=".25"/>' + monitor(780, 110, 'axk-mon') + '<g><rect x="60" y="230" width="120" height="196" rx="8" fill="#B9C7CC"/><rect x="72" y="244" width="96" height="60" rx="4" fill="#1D2438"/><path d="M80 284 h20 l6 -14 l8 26 l6 -12 h50" stroke="#66C7FF" stroke-width="2" fill="none" class="ecg"/><circle cx="96" cy="340" r="14" fill="#E4E9F2" stroke="#7A8AA0" stroke-width="3"/><circle cx="144" cy="340" r="14" fill="#E4E9F2" stroke="#7A8AA0" stroke-width="3"/></g><g><rect x="760" y="300" width="160" height="12" rx="4" fill="#C7CFDD"/><rect x="834" y="312" width="12" height="114" fill="#9AA6BC"/><path d="M780 296 h30 M820 296 l20 -6 M860 294 h36" stroke="#7A8AA0" stroke-width="4" stroke-linecap="round"/></g>'; },
    odyo: function () { return duvar('#EFEDF6', '#DEDAEC') + '<rect x="560" y="80" width="400" height="346" rx="10" fill="#C9C2DE" stroke="#9E95C2" stroke-width="6"/><rect x="600" y="120" width="180" height="120" rx="6" fill="#BFE0F5" stroke="#fff" stroke-width="8"/><g fill="#B3AAD1">' + (function () { var s = ''; for (var i = 0; i < 6; i++) for (var j = 0; j < 4; j++) s += '<rect x="' + (800 + j * 38) + '" y="' + (110 + i * 48) + '" width="30" height="40" rx="4"/>'; return s; })() + '</g>' + masa(250, 300) + kapi(40) + saat(460, 80) + '<g><rect x="300" y="262" width="110" height="38" rx="6" fill="#2E3A5C"/><circle cx="330" cy="281" r="9" fill="#E7B14A"/><circle cx="360" cy="281" r="9" fill="#66C7FF"/><rect x="376" y="272" width="24" height="18" rx="3" fill="#4BE08A"/></g>'; },
    dkt: function () { return duvar('#F6EEF4', '#EADDE7') + pencere(400, 70) + kapi(40) + '<rect x="660" y="90" width="120" height="170" rx="60" fill="#DCE9F6" stroke="#B9C7D8" stroke-width="6"/><path d="M690 140 q30 -20 60 0" stroke="#fff" stroke-width="6" fill="none" opacity=".7"/>' + masa(320, 320, false) + '<g><rect x="360" y="296" width="40" height="24" rx="4" fill="#D9472B"/><rect x="408" y="290" width="30" height="30" rx="4" fill="#2F6BFF"/><circle cx="470" cy="306" r="14" fill="#E7B14A"/></g>' + afis(820, 120, '<g transform="translate(875 190)" font-family="Instrument Sans,sans-serif" font-weight="800" text-anchor="middle"><text y="-20" font-size="22" fill="#D9472B">a</text><text y="10" font-size="22" fill="#2F6BFF">ba</text><text y="40" font-size="22" fill="#2E8E5B">top</text></g>') + bitki(960, 426); },
    fizyo: function () { return duvar('#EEF3EA', '#DCE6D6') + pencere(380, 70) + kapi(40) + saat(600, 80) + '<g stroke="#9A7650" stroke-width="10" stroke-linecap="round"><path d="M680 300 h260 M680 340 h260"/><path d="M690 300 v126 M930 300 v126" stroke="#7A8AA0"/></g><circle cx="300" cy="380" r="46" fill="#2F6BFF" opacity=".85"/><rect x="430" y="408" width="200" height="18" rx="9" fill="#5E8F4A"/><g stroke="#C9A27A" stroke-width="8">' + (function () { var s = ''; for (var i = 0; i < 6; i++) s += '<path d="M' + (820 + i * 26) + ' 90 v190"/>'; return s; })() + '<path d="M810 100 h150 M810 160 h150 M810 220 h150"/></g>'; },
    /* 01.11.2026: hastane eczanesi (ilaç rafları, tezgâh, ışıklı artı) ve dahiliye servisi (yatan hasta, monitör, serum) */
    eczane: function () { var raf = '', R = ['#E7EEF7', '#F7D9D2', '#E1F0E6', '#FCE4C7', '#E6E1F7', '#FFF1D6', '#F3D9E4', '#DCEFF7']; for (var k = 0; k < 4; k++) { raf += '<rect x="560" y="' + (96 + k * 58) + '" width="400" height="8" fill="#C29A6A"/>'; for (var i = 0; i < 9; i++) raf += '<rect x="' + (568 + i * 43) + '" y="' + (62 + k * 58) + '" width="36" height="34" rx="3" fill="' + R[(i + k * 3) % R.length] + '" stroke="#9AA6BC" stroke-width="1.5"/>'; } return duvar('#F3EEFA', '#E6DDF3') + kapi(40) + saat(300, 80) + '<rect x="550" y="40" width="420" height="300" rx="6" fill="#E9DFF6" stroke="#C9B8E4" stroke-width="4"/>' + raf + '<g transform="translate(440 60)"><rect x="-14" y="0" width="28" height="80" rx="5" fill="#1F9B62"/><rect x="-40" y="26" width="80" height="28" rx="5" fill="#1F9B62"/></g><rect x="790" y="336" width="200" height="90" rx="6" fill="#D6B48A" stroke="#8A6640" stroke-width="4"/><rect x="790" y="330" width="200" height="14" rx="4" fill="#C29A6A"/><rect x="870" y="296" width="80" height="40" rx="4" fill="#1D2438"/><rect x="876" y="302" width="68" height="28" rx="2" fill="#7FE0C2" opacity=".8"/>' + bitki(200, 426); },
    servis: function () { return duvar('#EAF2FA', '#D8E5F2') + pencere(60, 70) + '<path d="M0 250 H1000" stroke="#7FA9DD" stroke-width="10"/><rect x="600" y="70" width="140" height="40" rx="6" fill="#C7D3E0"/><circle cx="630" cy="90" r="8" fill="#2E8E5B"/><circle cx="660" cy="90" r="8" fill="#2F6BFF"/><text x="690" y="96" font-family="JetBrains Mono,monospace" font-size="16" font-weight="700" fill="#2F5F9E">712</text>' + monitor(770, 120, 'axk-mon') + serum(740, 150) + saat(520, 80); }
  };
  var YAKIN = { acil: [190, 60, 790, 440], servis: [190, 60, 790, 440], eczane: [120, 80, 760, 430], ameliyathane: [190, 40, 790, 450], odyo: [60, 80, 720, 430], dkt: [40, 80, 720, 430], fizyo: [60, 80, 720, 430] };
  var DUVAR = { eczane: '#F3EEFA', servis: '#EAF2FA', poliklinik: '#EEF2F2', diyet: '#F7F0E2', acil: '#E6EEF3', ameliyathane: '#D9EAE6', odyo: '#EFEDF6', dkt: '#F6EEF4', fizyo: '#EEF3EA' };
  /* oda yerleşimi: hasta / mentor / refakat konumları */
  var YER = {
    poliklinik: { hasta: [280, 426], mentor: [640, 426], refakat: [170, 426] },
    diyet: { hasta: [280, 426], mentor: [640, 426], refakat: [170, 426] },
    odyo: { hasta: [200, 426], mentor: [470, 426], refakat: [120, 426] },
    dkt: { hasta: [300, 426], mentor: [600, 426], refakat: [120, 426] },
    fizyo: { hasta: [250, 426], mentor: [560, 426], refakat: [150, 426] },
    acil: { yatak: [270, 340], mentor: [690, 426], refakat: [150, 426] },
    servis: { yatak: [270, 340], mentor: [690, 426], refakat: [150, 426] },
    eczane: { hasta: [300, 426], mentor: [700, 426], refakat: [180, 426] },
    ameliyathane: { yatak: [270, 340], mentor: [640, 300], refakat: [200, 426] }
  };

  var sahneSVG = function (sen) {
    var oda = sen.oda, Y = YER[oda], h = sen.hasta, s = '<svg class="room" viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + X(sen.odaAd || oda) + ': ' + X(h.ad) + '">';
    s += ODA[oda]();
    var yat = h.poz === 'yat' || oda === 'acil' || oda === 'ameliyathane' || oda === 'servis';
    if (sen.refakat) s += '<g data-who="refakat">' + kisi(Object.assign({ x: Y.refakat[0], y: Y.refakat[1], rol: 'refakat' }, cesit(sen, sen.refakat, 'r'))) + '</g>';
    var m = sen.mentor, mx = Y.mentor, cerrah = oda === 'ameliyathane';
    var mes = cerrah ? 'cerrah' : /^(Uzm\. )?Hem/.test(m.ad || '') || oda === 'servis' ? 'hemsire' : oda === 'fizyo' ? 'fizyo' : oda === 'eczane' ? 'eczaci' : 'doktor', MIC = { cerrah: '#3E8E7E', hemsire: '#4E8FC8', fizyo: '#2E7D6B', eczaci: '#7A4FA8' };
    var mentorSVG = '<g data-who="mentor">' + kisi({ meslek: mes, sacTip: m.sacTip, sakal: m.sakal, gozluk: m.gozluk, x: mx[0], y: mx[1] + (cerrah ? 126 : 0), rol: 'mentor', cins: m.cins || 'K', ten: m.ten || TEN[1], sac: m.sac || '#2E241C', ic: MIC[mes] || '#7FA6E0', bone: cerrah ? '#3E8E7E' : null, maske: cerrah ? '#9FD8D0' : null, flip: true }) + '</g>';
    if (cerrah) s += mentorSVG;                                                    /* cerrah masanın arkasında */
    if (yat) s += yatak(Y.yatak[0] - 30, 330, 480);
    if (yat) s += '<g data-who="hasta">' + yatan(Object.assign({ x: Y.yatak[0] + 30, y: Y.yatak[1], ortu: oda === 'ameliyathane' ? '#7FB8A8' : '#9CC6E8', uyutuldu: oda === 'ameliyathane' && !h.uyanik }, h)) + '</g>';
    else { var hv = cesit(sen, h), ay = h.poz === 'ayakta'; s += '<g data-who="hasta">' + (oda !== 'fizyo' && !ay && !hv.tekerlekli ? sandalye(Y.hasta[0], Y.hasta[1]) : '') + '<g class="axk-duran">' + kisi(Object.assign({ x: Y.hasta[0], y: Y.hasta[1] }, hv, { poz: ay ? 'ayakta' : 'otur' })) + '</g>' + (ay || hv.tekerlekli ? '' : '<g class="axk-gelen" display="none" aria-hidden="true">' + kisi(Object.assign({ x: Y.hasta[0], y: Y.hasta[1] }, hv, { poz: 'ayakta' })) + '</g>') + '</g>'; }
    if (!cerrah) s += mentorSVG;
    s += '</svg>';
    return s;
  };

  /* ----------------------------- oynatıcı ----------------------------- */
  var ACIK = null;
  var ADIM_AD = { sor: 'Anamnez', eylem: 'Muayene', karar: 'Karar', devir: 'Plan' };
  var open = function (sen, opt) {
    if (typeof sen === 'string') sen = SEN[sen];
    if (!sen) return null;
    opt = opt || {};
    if (ACIK) ACIK.kapat(true);
    if (!D.getElementById('axk-css')) { var st = D.createElement('style'); st.id = 'axk-css'; st.textContent = CSS; D.head.appendChild(st); }
    var prevFocus = D.activeElement, ov = D.createElement('div');
    ov.className = 'axk'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', (sen.odaAd || '') + ' · ' + sen.baslik);
    var asamalar = []; sen.adimlar.forEach(function (a) { var n = a.baslik && a.tip !== 'devir' ? a.baslik : ADIM_AD[a.tip]; if (n && asamalar.indexOf(n) < 0) asamalar.push(n); });
    ov.innerHTML = '<div class="axk-top"><div class="t"><b>' + X(sen.odaAd || '') + ' · ' + X(sen.hasta.hitap || sen.hasta.ad) + '</b><small>' + X(sen.baslik) + '</small></div>' +
      '<div class="axk-steps">' + asamalar.map(function (n) { return '<span data-as="' + X(n) + '">' + X(n) + '</span>'; }).join('') + '</div>' +
      ((sen.vital || sen.oda === 'acil' || sen.oda === 'ameliyathane' || sen.oda === 'servis') ? '<button type="button" class="axk-nb axk-ses" data-k="ses" aria-pressed="false" aria-label="Monitör sesi">Ses</button>' : '') + (W.AXMUAYENE && W.AXFIZ ? '<button type="button" class="axk-nb axk-on" data-k="pe">Elle muayene</button>' : '') + (W.speechSynthesis ? '<button type="button" class="axk-nb axk-ses" data-k="tts" aria-pressed="false">Sesli</button>' : '') + '<button type="button" class="axk-nb" data-k="not">Dosya</button><button type="button" class="axk-x" data-k="x" aria-label="Sahneyi kapat">×</button></div>' +
      '<div class="axk-body"><div class="axk-stage"><div class="axk-scene">' + sahneSVG(sen) + '</div><div class="axk-panel" aria-live="polite"></div></div>' +
      '<aside class="axk-side" aria-label="Hasta dosyası"><span class="k">hasta dosyası</span><h3>' + X(sen.hasta.ad) + ', ' + X(sen.hasta.yas) + '</h3><ul data-notlar><li class="empty" style="background:none;border:0;padding:0">Görüşmede öğrendiklerin burada birikir.</li></ul><div data-trend></div></aside></div>';
    D.body.appendChild(ov);
    var $ = function (q) { return ov.querySelector(q); };
    var panel = $('.axk-panel'), scene = $('.axk-scene');
    scene.style.background = 'linear-gradient(180deg,' + (DUVAR[sen.oda] || '#E3DCCD') + ' 0 76.8%,#BFAF93 76.8% 100%)';
    /* sinematik giriş: kamera kapıdan odaya süzülür */
    if (!RM) { var svr = scene.querySelector('svg.room'); if (svr) { svr.classList.add('kamera'); setTimeout(function () { svr.classList.remove('kamera'); }, 1900); } }
    /* dar ekranda sahneyi karakterlere yaklaştır */
    if (W.innerWidth < 700) { var vb = YAKIN[sen.oda] || [90, 80, 720, 430], sv = scene.querySelector('svg.room'); sv.setAttribute('viewBox', vb.join(' ')); scene.style.aspectRatio = vb[2] + '/' + vb[3]; }
    var S = { i: -1, sec: {}, yaz: null };
    var notlar = [];
    var not = function (b, t) {
      notlar.push([b, t]);
      $('[data-notlar]').innerHTML = notlar.map(function (n) { return '<li><b>' + X(n[0]) + '</b>' + X(n[1]) + '</li>'; }).join('');
    };
    /* ---------- canlı monitör: akan EKG ve SpO₂ dalgası, eşik alarmı, isteğe bağlı ses ---------- */
    var vit = Object.assign({}, sen.vital || {});
    /* odada duvar monitörü yoksa (poliklinik, bölüm odaları) vital bulgusu olan hastaya taşınabilir monitör */
    if (sen.vital && !ov.querySelector('#axk-mon')) { var mk = D.createElement('div'); mk.className = 'axk-mon2'; mk.setAttribute('aria-hidden', 'true'); mk.innerHTML = '<svg viewBox="0 0 190 122">' + monitor(0, 0, 'axk-mon') + '</svg>'; scene.appendChild(mk); }
    var MON = { el: ov.querySelector('#axk-mon'), ses: false, son: 0, faz: 0, pfaz: 0, i: 0, ekg: [], ple: [], rr: 1, al: false, alT: 0, jit: { nabiz: 0, spo2: 0 }, ek: 0 };
    try { MON.ses = W.localStorage.getItem('axk.ses') === '1'; } catch (e) {}
    var esik = function () { var sys = parseInt(String(vit.ta || ''), 10); return { nabiz: vit.nabiz != null && (vit.nabiz > 120 || vit.nabiz < 50), spo2: vit.spo2 != null && vit.spo2 < 92, ta: !!sys && (sys >= 180 || sys < 90) }; };
    var vitalYaz = function (alarm) {
      var mon = MON.el; if (!mon) return;
      var a = esik(); alarm = alarm || {}; MON.al = false;
      ['nabiz', 'ta', 'spo2'].forEach(function (k) {
        var t = mon.querySelector('[data-v="' + k + '"]'), on = !!(alarm[k] || a[k]); if (on) MON.al = true;
        var v = vit[k]; if (v != null && k === 'nabiz') v = Math.round(v + MON.ek + MON.jit.nabiz); if (v != null && k === 'spo2') v = Math.min(100, Math.round(v + MON.jit.spo2));
        if (t) { t.textContent = v != null ? v + (k === 'spo2' ? '%' : '') : '—'; t.classList.toggle('alarm', on); }
      });
      mon.classList.toggle('mon-al', MON.al);
      var u = mon.querySelector('.mon-uyari'); if (u) u.setAttribute('display', MON.al ? 'inline' : 'none');
    };
    vitalYaz();
    /* EKG biçimi (faz 0..1): P, QRS, T; düzensiz ritimde P yok */
    var ekgY = function (f, duz) {
      var g = function (m, s, a) { return a * Math.exp(-Math.pow((f - m) / s, 2)); };
      return (duz ? 0 : g(0.16, 0.025, 0.12)) + g(0.30, 0.008, -0.12) + g(0.32, 0.009, 1) + g(0.345, 0.01, -0.28) + g(0.56, 0.05, 0.26) + (duz ? (Math.random() - 0.5) * 0.05 : 0);
    };
    var pleY = function (f) { var x = (f + 1 - 0.38) % 1; return Math.exp(-Math.pow((x - 0.18) / 0.1, 2)) + 0.35 * Math.exp(-Math.pow((x - 0.45) / 0.08, 2)); };
    var BIP = null;
    var bip = function (fr, sure, kaz) { if (!MON.ses || RM) return; try { BIP = BIP || new (W.AudioContext || W.webkitAudioContext)(); var t = BIP.currentTime, o = BIP.createOscillator(), g = BIP.createGain(); o.frequency.value = fr; g.gain.setValueAtTime(kaz || 0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + sure); o.connect(g); g.connect(BIP.destination); o.start(t); o.stop(t + sure + 0.02); } catch (e) {} };
    var NW = 166, BOS = 9;
    var monCiz = function (ts) {
      if (!MON.el || !ov.parentNode) return;
      MON.raf = W.requestAnimationFrame(monCiz);
      if (ts - MON.son < 33) return;
      var dt = MON.son ? Math.min(0.1, (ts - MON.son) / 1000) : 0.033; MON.son = ts;
      var hr = vit.nabiz ? vit.nabiz + MON.ek : 0, duz = vit.ritim === 'duzensiz', n = Math.max(1, Math.round(dt * 42));
      for (var j = 0; j < n; j++) {
        var per = hr ? (60 / hr) * MON.rr : 1, onceki = MON.faz;
        MON.faz += (dt / n) / per;
        if (onceki < 0.32 && MON.faz >= 0.32 && hr) bip(vit.spo2 ? 520 + (vit.spo2 - 85) * 22 : 880, 0.06);
        if (MON.faz >= 1) { MON.faz -= 1; MON.rr = duz ? 0.7 + Math.random() * 0.6 : 1; }
        MON.ekg[MON.i] = hr ? ekgY(MON.faz, duz) : 0; MON.ple[MON.i] = hr && vit.spo2 ? pleY(MON.faz) * (vit.spo2 < 92 ? 0.55 : 1) : 0;
        MON.i = (MON.i + 1) % NW;
      }
      var yol = function (el, buf, amp) {
        var x0 = +el.getAttribute('data-x'), y0 = +el.getAttribute('data-y'), d = '', kalem = false;
        for (var k = 0; k < NW; k++) { var bosta = ((k - MON.i + NW) % NW) < BOS; if (bosta || buf[k] == null) { kalem = false; continue; } d += (kalem ? 'L' : 'M') + (x0 + k) + ' ' + (y0 - buf[k] * amp).toFixed(1) + ' '; kalem = true; }
        el.setAttribute('d', d || 'M' + x0 + ' ' + y0);
      };
      var e = MON.el.querySelector('.mon-ekg'), p = MON.el.querySelector('.mon-ple');
      if (e) yol(e, MON.ekg, 22); if (p) yol(p, MON.ple, 10);
      if (MON.al && ts - MON.alT > 1600) { MON.alT = ts; bip(988, 0.18, 0.07); setTimeout(function () { bip(784, 0.22, 0.07); }, 200); }
    };
    if (MON.el && !RM) MON.raf = W.requestAnimationFrame(monCiz);
    else if (MON.el) { for (var q0 = 0; q0 < NW; q0++) { MON.faz = (q0 / 42) / (vit.nabiz ? 60 / vit.nabiz : 1) % 1; MON.ekg[q0] = vit.nabiz ? ekgY(MON.faz) : 0; MON.ple[q0] = vit.spo2 ? pleY(MON.faz) : 0; } MON.i = NW - 1; monCiz(1000); W.cancelAnimationFrame(MON.raf); }
    /* sayılar gerçek monitördeki gibi hafifçe oynar (taban değer değişmez) */
    MON.jt = setInterval(function () { if (vit.nabiz != null) MON.jit.nabiz = Math.round((Math.random() - 0.5) * 3); if (vit.spo2 != null) MON.jit.spo2 = vit.spo2 >= 99 ? -Math.round(Math.random()) : Math.round((Math.random() - 0.5) * 2); vitalYaz(MON.sonAlarm); }, 2600);

    /* ---------- canlı fizyoloji (06.11.2026, labs/klinik/klinik-fizyoloji.js): vitaller zamanla akar ----------
       Tedavisiz hasta örüntüsüne göre kötüleşir; doğru karar ve endikasyonlu müdahale düzeltir. Solunum, ateş ve
       NEWS2 sahnede, son 3 dakikanın eğrisi hasta dosyasında. Kritik eşikte uyarı; puan ayrı: "hasta güvenliği". */
    var FZ = W.AXFIZ && sen.vital ? W.AXFIZ.kur(vit) : null, FZT = [], FZK = { son: 0 };
    var fzSenk = function () { var v = W.AXFIZ.vital(FZ); vit.nabiz = v.nabiz; vit.ta = v.ta; vit.spo2 = v.spo2; vit.solunum = v.solunum; vit.ates = v.ates; };
    var fzCiz = function () {
      if (!FZ) return;
      var vb = scene.querySelector('.axk-vb'); if (!vb) { vb = D.createElement('div'); vb.className = 'axk-vb'; vb.setAttribute('aria-hidden', 'true'); scene.appendChild(vb); }
      var p = W.AXFIZ.news2(FZ), rk = W.AXFIZ.risk(p);
      vb.innerHTML = '<span>SS ' + Math.round(FZ.rr) + '/dk</span><span>Ateş ' + (Math.round(FZ.ates * 10) / 10).toLocaleString('tr-TR') + ' °C</span><span class="nw' + (p >= 7 ? ' y' : p >= 5 ? ' o' : '') + '">NEWS2 ' + p + (rk !== 'yok' ? ' · ' + rk + ' risk' : '') + '</span>';
      var kr = W.AXFIZ.kritik(FZ), kz = scene.querySelector('.axk-kriz');
      if (kr && !kz) {
        kz = D.createElement('div'); kz.className = 'axk-kriz'; kz.setAttribute('role', 'alert'); scene.appendChild(kz);
      }
      if (kr) kz.textContent = 'Hasta kötüleşiyor: ' + [FZ.spo2 != null && FZ.spo2 < 90 ? 'SpO₂ %' + Math.round(FZ.spo2) : '', FZ.sys != null && FZ.sys < 90 ? 'TA ' + Math.round(FZ.sys) + '/' + Math.round(FZ.dia) : '', FZ.hr > 130 ? 'nabız ' + Math.round(FZ.hr) : ''].filter(Boolean).join(' · ') + ' — hemen müdahale et.';
      else if (kz) kz.remove();
    };
    var fzTrend = function () {
      var el = ov.querySelector('[data-trend]'); if (!el || !FZ || FZT.length < 2) return;
      var Wd = 260, Hd = 84, n = FZT.length, x = function (i) { return (i / Math.max(1, 89)) * Wd; };
      var yol = function (k, lo, hi) { return FZT.map(function (r, i) { var v = r[k]; if (v == null) return ''; return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + (Hd - 4 - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * (Hd - 8)).toFixed(1); }).join(' '); };
      el.innerHTML = '<div class="axk-trend"><small>VİTAL SEYRİ · SON ' + Math.round(n * 2 / 60 * 10) / 10 + ' DK</small><svg viewBox="0 0 ' + Wd + ' ' + Hd + '" aria-label="Vital seyri"><path d="' + yol('hr', 40, 170) + '" stroke="#4BE08A" stroke-width="2" fill="none"/><path d="' + yol('spo2', 78, 100) + '" stroke="#66C7FF" stroke-width="2" fill="none"/><path d="' + yol('sys', 60, 200) + '" stroke="#FFD45A" stroke-width="2" fill="none"/></svg>' +
        '<small style="color:#4BE08A">nabız</small> <small style="color:#66C7FF">SpO₂</small> <small style="color:#FFD45A">sistolik TA</small></div>';
    };
    if (FZ) {
      FZK.iv = setInterval(function () {
        if (!ov.parentNode) return;
        W.AXFIZ.ilerle(FZ, 1); fzSenk(); vitalYaz(MON.sonAlarm); fzCiz();
        if (++FZK.son % 2 === 0) { FZT.push({ hr: FZ.hr, spo2: FZ.spo2, sys: FZ.sys }); if (FZT.length > 90) FZT.shift(); fzTrend(); }
      }, 1000);
      fzCiz();
      /* müdahale çubuğu: acil, servis, ameliyathane ya da riskli hasta */
      if (/^(acil|servis|ameliyathane)$/.test(sen.oda) || W.AXFIZ.news2(FZ) >= 3) {
        var mb = D.createElement('div'); mb.className = 'axk-mud'; mb.innerHTML = '<b>müdahale</b>' + W.AXFIZ.MUDAHALE.map(function (m) { return '<button type="button" data-mud="' + m.k + '" title="' + X(m.uzun) + '">' + X(m.ad) + '</button>'; }).join('');
        scene.appendChild(mb);
        mb.addEventListener('click', function (e) {
          var b = e.target.closest('[data-mud]'); if (!b || b.disabled) return;
          var k = b.getAttribute('data-mud'), m = W.AXFIZ.MUDAHALE.filter(function (x) { return x.k === k; })[0];
          var r = W.AXFIZ.uygula(FZ, k, { agri: IF.taban === 'agri' || MON.ek > 0 || /ağrı|agri/i.test((sen.hasta && sen.hasta.ifade) || '') });
          if (r.uygun === null) { popup(m.ad, r.mesaj); return; }
          b.disabled = true; b.classList.add(r.uygun ? 'ok' : 'no');
          popup(m.ad, r.uygun ? 'uygun' : 'gereksiz'); not('Müdahale · ' + m.ad, r.mesaj);
          var f = D.createElement('p'); f.className = 'axk-fb ' + (r.uygun ? 'ok' : 'no'); f.innerHTML = '<b>' + X(KIM.mentor) + ':</b> ' + X(r.mesaj); panel.appendChild(f);
          if (r.uygun && !r.notr) setTimeout(function () { ifadeYap('rahat', 2600); }, 1400);
          fzSenk(); vitalYaz(MON.sonAlarm); fzCiz();
        });
      }
    }

    /* ---------- hastanın yüz ifadesi: muayene ve karara göre değişir ---------- */
    var IF = { taban: (sen.hasta && sen.hasta.ifade) || 'normal', t: null };
    var ifadeYap = function (k, sure) {
      var hg = ov.querySelector('[data-who="hasta"]'); if (!hg || !hg.querySelector('[data-yz="' + k + '"]')) return;
      Array.prototype.forEach.call(hg.querySelectorAll('[data-yz]'), function (g) { if (g.getAttribute('data-yz') === k) g.removeAttribute('display'); else g.setAttribute('display', 'none'); });
      hg.setAttribute('data-ifade', k);
      clearTimeout(IF.t);
      if (sure) IF.t = setTimeout(function () { ifadeYap(IF.taban); if (MON.ek) { MON.ek = 0; vitalYaz(MON.sonAlarm); } }, RM ? sure / 2 : sure);
    };
    /* seçenek: o.ifade açıkça verilir; yoksa zararlı eylem endişe, “ağrı/bağır/ağla” geçen sonuç ağrı yüzü yapar */
    var tepki = function (o, metin) {
      var k = o.ifade || (o.puan < 0 ? 'endise' : /ağrı|acı|bağır|çığlık|ağla|irkil/i.test(metin || '') ? 'agri' : null);
      if (!k) return;
      if (k === 'rahat' || k === 'normal') { IF.taban = k; ifadeYap(k); return; }
      if (k === 'agri' && vit.nabiz != null && !o.vital) { MON.ek = 6; vitalYaz(MON.sonAlarm); }
      ifadeYap(k, 3200);
    };
    var konusan = function (kim, on) { var g = ov.querySelector('[data-who="' + kim + '"]'); if (g) g.classList.toggle('talk', !!on); if (on) konusanaBak(kim); };
    /* bakış (27.11.2026): biri konuşurken diğerleri ona bakar; imleç sahnede gezinirken herkes imlece bakar */
    var BAK = { kim: null, t: 0, z: null };
    var gozCevir = function (hedefOf) {
      if (RM) return;
      Array.prototype.forEach.call(ov.querySelectorAll('[data-who]'), function (w) {
        var kg = w.querySelector('.kisi'), bb = kg && kg.querySelectorAll('.bebek'); if (!bb || !bb.length) return;
        var bas = kg.querySelector('.bas') || kg.querySelector('.blink'), r = bas.getBoundingClientRect(); if (!r.width) return;
        var cx = r.left + r.width / 2, cy = r.top + r.height * .45, h = hedefOf(w), dx = 0, dy = 0;
        if (h) { var vx = h.x - cx, vy = h.y - cy, L = Math.sqrt(vx * vx + vy * vy); if (L > 6) { dx = vx / L; dy = vy / L; } }
        var m = kg.getScreenCTM && kg.getScreenCTM(), fx = m && m.a < 0 ? -1 : 1;
        Array.prototype.forEach.call(bb, function (b) { b.setAttribute('transform', 'translate(' + (dx * 2.2 * fx).toFixed(2) + ' ' + (dy * 1.4).toFixed(2) + ')'); });
      });
    };
    var basMerkez = function (kim) { var b = ov.querySelector('[data-who="' + kim + '"] .bas') || ov.querySelector('[data-who="' + kim + '"] .blink'); if (!b) return null; var r = b.getBoundingClientRect(); return r.width ? { x: r.left + r.width / 2, y: r.top + r.height * .45 } : null; };
    var konusanaBak = function (kim) { BAK.kim = kim; var h = kim && basMerkez(kim); gozCevir(function (w) { return w.getAttribute('data-who') === kim ? null : h; }); };
    scene.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return; var now = Date.now(); if (now - BAK.t < 70) return; BAK.t = now;
      gozCevir(function () { return { x: e.clientX, y: e.clientY }; });
      clearTimeout(BAK.z); BAK.z = setTimeout(function () { konusanaBak(BAK.kim); }, 2200);
    });
    /* giriş: hasta kapıdan yandan yürüyerek gelir, sandalyenin önünde öne dönüp oturur; yakını arkasından gelir, sorumlu el sallar */
    var sahneG = function (k) { return ov.querySelector('[data-who="' + k + '"]'); };
    var giris = function () {
      if (RM) return 0; var hg = sahneG('hasta'), rg = sahneG('refakat'), mg = sahneG('mentor'), sure = 500, Y = YER[sen.oda], dg = hg && hg.querySelector('.axk-duran'), gg = hg && hg.querySelector('.axk-gelen');
      if (mg && sen.oda !== 'ameliyathane') { setTimeout(function () { mg.classList.add('selam'); }, 650); setTimeout(function () { mg.classList.remove('selam'); }, 2500); }
      if (dg) { var ay = !gg, x0 = 70 - Y.hasta[0], tk = ay && dg.querySelector('.tk-on'), g = gg || dg; sure = Math.abs(x0) / (ADIM / 1.05) * 1000 + 350;
        if (gg) { dg.setAttribute('display', 'none'); gg.removeAttribute('display'); }
        if (tk) { g.style.transition = 'none'; g.style.transform = 'translateX(' + x0 + 'px)'; void g.getBoundingClientRect(); g.style.transition = 'transform ' + sure + 'ms ease-out'; g.style.transform = 'none'; }
        else yurut(g, x0, 0, 1, 1.05, function () { setTimeout(function () { if (gg && dg.isConnected) { gg.setAttribute('display', 'none'); dg.removeAttribute('display'); } }, 260); }); }
      if (rg) { var rx = -60 - Y.refakat[0]; yurut(rg, rx, 0, 1, 1.05); }
      return Math.min(sure, 1700);
    };
    var cikis = function () {
      ['hasta', 'refakat'].forEach(function (k, i) { var g = sahneG(k); if (!g) return; var dg = g.querySelector('.axk-duran') || g, gg = g.querySelector('.axk-gelen'), y = gg || dg, tk = g.querySelector('.tk-on'); if (!g.querySelector('.k2-on') && !tk) return;
        if (RM) { y.style.opacity = 0; dg.style.opacity = 0; return; } if (gg) { dg.setAttribute('display', 'none'); gg.removeAttribute('display'); }
        var kg = y.querySelector('.kisi'), X0 = YER[sen.oda][k][0]; if (tk) { y.style.transition = 'transform 1.8s ease-in'; y.style.transform = 'translateX(' + (-X0 - 160) + 'px)'; return; }
        if (kg) kg.setAttribute('transform', kg.getAttribute('transform').replace(/scale\((-?[\d.]+)/, function (m, n) { return 'scale(' + (-Math.abs(+n)); })); setTimeout(function () { yurut(y, 0, -X0 - 120, 1, .95, function () { y.style.opacity = 0; }); }, i * 250); });
    };
    /* sinematik kamera: konuşana hafifçe yaklaş (geniş ekranda; hareket azaltmada yok) */
    var MU = null, TTS = { on: false };
    try { TTS.on = W.localStorage.getItem('axk.tts') === '1'; } catch (e) {}
    var SG = { on: false };
    try { SG.on = W.localStorage.getItem('axk.sesgor') === '1'; } catch (e) {}
    var kamera = function (kim) {
      var sv = scene.querySelector('svg.room'); if (!sv || RM || W.innerWidth < 900) return;
      var g = kim && ov.querySelector('[data-who="' + kim + '"]'), b = null;
      try { b = g && g.getBBox(); } catch (e) {}
      if (!b || !b.width) { sv.style.transform = ''; return; }
      sv.style.transformOrigin = ((b.x + b.width / 2) / 10).toFixed(1) + '% ' + ((b.y + b.height * 0.3) / 5.6).toFixed(1) + '%';
      sv.style.transform = 'scale(1.07)';
    };
    /* ses seçimi (27.11.2026): Türkçe sesler arasında doğal (neural/online) olanı ve cinsiyete uyanı öne al */
    var sesSec = function (erkek) {
      var vs = W.speechSynthesis.getVoices().filter(function (v) { return /^tr/i.test(v.lang); }); if (!vs.length) return null;
      var E = /ahmet|tolga|cem|kerem|erkek|\bmale/i, K = /emel|seda|yelda|filiz|female|kadın|google/i;
      var puan = function (v) { var n = v.name || ''; return (/natural|online|neural|premium|enhanced/i.test(n) ? 4 : 0) + ((erkek ? E : K).test(n) && !(erkek && /female/i.test(n)) ? 3 : 0); };
      var en = vs.slice().sort(function (a, b) { return puan(b) - puan(a); })[0];
      return { ses: en, uygun: puan(en) % 4 >= 3 };
    };
    /* sesli sahne: konuşan karakter Türkçe sesle okunur (tarayıcının kendi sesi; kadın/erkek, yaşa göre ton) */
    var sesliOku = function (kim, metin) {
      if (!TTS.on || !W.speechSynthesis || !W.SpeechSynthesisUtterance || kim === 'anlatici' || kim === 'sen') return;
      try {
        W.speechSynthesis.cancel();
        var u = new W.SpeechSynthesisUtterance(metin), kk = kim === 'mentor' ? sen.mentor : kim === 'refakat' ? (sen.refakat || {}) : sen.hasta;
        u.lang = 'tr-TR'; u.rate = kk.gorunum === 'yasli' ? 0.94 : 1.02;
        var v = sesSec(kk.cins === 'E'), uyar = v && v.uygun ? 0 : (kk.cins === 'E' ? -0.15 : 0.15);
        u.pitch = Math.max(0.5, Math.min(1.8, 1 + uyar + (kk.gorunum === 'cocuk' ? 0.35 : kk.gorunum === 'yasli' ? -0.12 : 0)));
        if (v) u.voice = v.ses;
        W.speechSynthesis.speak(u);
        return u;
      } catch (e) {}
      return null;
    };
    var KIM = { hasta: sen.hasta.hitap || sen.hasta.ad, mentor: (sen.mentor.unvan ? sen.mentor.unvan + ' ' : '') + sen.mentor.ad, refakat: sen.refakat ? sen.refakat.ad : 'Refakatçi', sen: 'Sen', anlatici: 'Sahne' };
    /* konuşma balonu: daktilo efekti; tıklayınca tamamlanır */
    var soyle = function (kim, metin, sonra) {
      clearInterval(S.yaz); ['hasta', 'mentor', 'refakat'].forEach(function (k) { konusan(k, false); });
      var box = D.createElement('div'); box.className = 'axk-say';
      box.innerHTML = '<span class="who ' + kim + '">' + X(KIM[kim] || kim) + '</span><p></p>';
      panel.innerHTML = ''; panel.appendChild(box);
      var p = box.querySelector('p'), i = 0, bitti = false;
      var u = null, bitir = function () { if (bitti) return; bitti = true; clearInterval(S.yaz); p.textContent = metin; if (!u) konusan(kim, false); if (sonra) sonra(); };
      konusan(kim, true); kamera(kim === 'hasta' || kim === 'mentor' || kim === 'refakat' ? kim : null); u = sesliOku(kim, metin);
      if (u) { var sus = function () { clearTimeout(u.t); if (S.sesli === u) S.sesli = null; konusan(kim, false); }; S.sesli = u; u.onend = u.onerror = sus; u.t = setTimeout(sus, metin.length * 95 + 3000); }   /* ağız ses bitene kadar oynar */
      if (RM) { bitir(); return box; }
      S.yaz = setInterval(function () { i += 2; p.innerHTML = X(metin.slice(0, i)) + '<span class="cur"></span>'; if (i >= metin.length) bitir(); }, 22);
      box.addEventListener('click', bitir);
      S.bitir = bitir;
      return box;
    };
    var asama = function (n) { Array.prototype.forEach.call(ov.querySelectorAll('[data-as]'), function (el) { var idx = asamalar.indexOf(el.getAttribute('data-as')), cur = asamalar.indexOf(n); el.className = idx === cur ? 'on' : idx < cur ? 'done' : ''; }); };
    var devam = function (lbl) { var r = D.createElement('div'); r.className = 'axk-row'; r.innerHTML = '<button type="button" class="axk-btn pri" data-k="ileri">' + X(lbl || 'Devam') + '</button>'; panel.appendChild(r); var b = r.querySelector('button'); setTimeout(function () { try { b.focus({ preventScroll: true }); } catch (e) {} }, 30); return b; };
    var popup = function (t, alt) { var old = scene.querySelector('.axk-pop'); if (old) old.remove(); var d = D.createElement('div'); d.className = 'axk-pop'; d.innerHTML = X(t) + (alt ? '<small>' + X(alt) + '</small>' : ''); scene.appendChild(d); clearTimeout(S.pt); S.pt = setTimeout(function () { d.remove(); }, 4200); };
    var parlat = function (sel) { var el = ov.querySelector(sel); if (!el) return; el.classList.remove('glow'); void el.getBoundingClientRect(); el.classList.add('glow'); };
    var ANIM = {
      tarti: function (o) { parlat('#axk-tarti'); var t = ov.querySelector('[data-v="kg"]'); if (t && o.deger) { var hedef = parseFloat(String(o.deger).replace(',', '.')) || 0, n = 0, st = RM ? 1 : 18; var iv = setInterval(function () { n++; t.textContent = (hedef * n / st).toFixed(1); if (n >= st) clearInterval(iv); }, 40); } },
      boy: function () { parlat('#axk-boy'); },
      monitor: function () { parlat('#axk-mon'); },
      mentor: function () { var g = ov.querySelector('[data-who="mentor"] .kolL'); if (g) { g.classList.remove('gest'); void g.getBoundingClientRect(); g.classList.add('gest'); } },
      hasta: function () { parlat('[data-who="hasta"]'); },
      /* taburcu: hasta (ve yakını) kapıya yürüyüp çıkar */
      cik: function () { cikis(); }
    };
    var git = function () {
      S.i++;
      var a = sen.adimlar[S.i];
      if (!a) return;
      var n = a.baslik && a.tip !== 'devir' ? a.baslik : ADIM_AD[a.tip]; if (n) asama(n);
      if (a.tip === 'konus') { if (a.ifade) { IF.taban = a.ifade; ifadeYap(a.ifade); } soyle(a.kim, a.metin, function () { devam().onclick = git; }); if (a.anim && ANIM[a.anim]) ANIM[a.anim](a); }
      else if (a.tip === 'sor' || a.tip === 'eylem') secimAdim(a);
      else if (a.tip === 'karar') kararAdim(a);
      else if (a.tip === 'devir') devirAdim(a);
    };
    var secimAdim = function (a) {
      var kullan = [], kalan = function () { return a.hak ? a.hak - kullan.length : null; };
      var ciz = function (son) {
        var box = son || D.createElement('div');
        var h = '<div class="axk-h"><b>' + X(a.baslik || (a.tip === 'sor' ? 'Anamnez' : 'Muayene')) + '</b><small>' + X(a.yonerge || '') + (a.hak ? ' · ' + kalan() + ' hak' : '') + '</small></div><div class="axk-ch">' +
          a.secenek.map(function (o) { var used = kullan.indexOf(o.id) >= 0; return '<button type="button" data-o="' + X(o.id) + '" class="' + (used ? 'used' : '') + '"' + (used || (a.hak && kalan() <= 0) ? ' disabled' : '') + '>' + X(o.t) + '</button>'; }).join('') + '</div>';
        box.innerHTML = h;
        var r = D.createElement('div'); r.className = 'axk-row'; r.innerHTML = '<button type="button" class="axk-btn' + ((a.hak && kalan() <= 0) || kullan.length === a.secenek.length ? ' pri' : '') + '" data-k="bitti">' + (kullan.length ? 'Yeterli, devam' : 'Atla') + '</button>'; box.appendChild(r);
        return box;
      };
      var liste = function () { var w = D.createElement('div'); panel.appendChild(ciz(w)); w.addEventListener('click', tik); if (a.tip === 'sor') serbest(w); };
      /* serbest soru (06.11.2026): öğrenci kendi sorusunu yazar ya da söyler. Yapay zekâ hasta (opt.aiSor, Medica
         köprüsü) senaryoya sadık cevap verir ve sorunun hangi hazır soruya denk geldiğini söyler; yoksa ya da yanıt
         gecikirse yerel eşleme (AXFIZ.eslestir). Denk gelen hazır soru kullanılmış sayılır: puanlama değişmez. */
      var serbest = function (w) {
        if (!W.AXFIZ) return;
        var dolu = a.hak && kalan() <= 0;
        var f = D.createElement('form'); f.className = 'axk-serbest'; f.setAttribute('novalidate', '');
        var SR = W.SpeechRecognition || W.webkitSpeechRecognition, SGV = !!(SR && W.speechSynthesis && W.SpeechSynthesisUtterance);
        f.innerHTML = '<input type="text" maxlength="240" autocomplete="off" aria-label="Kendi sorunu yaz" placeholder="' + (dolu ? 'Soru hakkın doldu' : 'Kendi sorunu yaz… (ör. Ağrı nasıl başladı?)') + '"' + (dolu ? ' disabled' : '') + '>' +
          (SR && !dolu ? '<button type="button" class="mik" aria-label="Sesle sor" title="Sesle sor">Mikrofon</button>' : '') + '<button type="submit"' + (dolu ? ' disabled' : '') + '>Sor</button>';
        w.appendChild(f);
        /* sesli görüşme (27.11.2026): açıkken hasta sesli cevap verir, cevap bitince mikrofon kendiliğinden dinler;
           eller serbest bir anamnez. Desteklemeyen tarayıcıda yazarak devam edilir. */
        var sgRow = D.createElement('div'); sgRow.className = 'axk-sg';
        sgRow.innerHTML = SGV ? '<button type="button" class="sg" aria-pressed="' + (SG.on ? 'true' : 'false') + '"><i aria-hidden="true"></i>Sesli görüşme</button><span class="sg-d" aria-live="polite">' + (SG.on ? 'Açık: hasta konuşup bitirince mikrofon seni dinler.' : 'Aç: soruyu söyle, hasta sesli cevap versin.') + '</span>'
          : '<span class="sg-d">Sesli görüşme için Chrome ya da Edge kullan; burada yazarak sorabilirsin.</span>';
        if (!dolu) w.insertBefore(sgRow, f);
        var sgD = sgRow.querySelector('.sg-d');
        var nt = D.createElement('p'); nt.className = 'axk-serbest-n'; nt.textContent = opt.aiSor ? 'Hasta senin sorunu anlayıp kendi sözleriyle cevaplar; denk gelen soru hakkından düşer.' : 'Sorun hazır sorularla eşlenir; denk gelen soru hakkından düşer.'; w.appendChild(nt);
        var inp = f.querySelector('input');
        var mik = f.querySelector('.mik');
        var HATA = { 'not-allowed': 'Mikrofon izni yok. Adres çubuğundaki mikrofon simgesinden izin verip yeniden dene.', 'service-not-allowed': 'Bu tarayıcı ses tanımaya izin vermiyor; yazarak sorabilirsin.', 'no-speech': 'Sesini duyamadım. Mikrofona dokunup yeniden söyle ya da yaz.', 'audio-capture': 'Mikrofon bulunamadı. Bağlı olduğundan emin ol.', network: 'Ses tanıma için internet bağlantısı gerekiyor.' };
        var balon = function (t) {
          var b = scene.querySelector('.axk-dinle');
          if (t == null) { if (b) b.remove(); var hg = ov.querySelector('[data-who="hasta"]'); if (hg) hg.classList.remove('dinle'); return; }
          if (!b) { b = D.createElement('div'); b.className = 'axk-dinle'; b.setAttribute('aria-hidden', 'true'); b.innerHTML = '<span class="dl"><i></i><i></i><i></i><i></i><i></i></span><b>Sen</b><span class="tx"></span>'; scene.appendChild(b); }
          b.querySelector('.tx').textContent = t || 'Dinliyorum…';
          var hg2 = ov.querySelector('[data-who="hasta"]'); if (hg2) hg2.classList.add('dinle');
        };
        if (mik) mik.onclick = function () {
          if (S.tanima) { try { S.tanima.stop(); } catch (e) {} return; }
          if (W.speechSynthesis && W.speechSynthesis.speaking) W.speechSynthesis.cancel();
          try {
            var t = new SR(), son = ''; t.lang = 'tr-TR'; t.interimResults = true; t.maxAlternatives = 1; S.tanima = t; mik.classList.add('on'); mik.textContent = 'Dinliyorum'; balon('');
            t.onresult = function (ev) { var r = ev.results[ev.results.length - 1]; son = r[0].transcript; inp.value = son; balon(son); if (r.isFinal) { try { t.stop(); } catch (e) {} balon(null); f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event('submit')); } };
            t.onerror = function (ev) { var h = HATA[ev && ev.error]; if (h) { nt.textContent = h; if (sgD) sgD.textContent = h; } if (ev && /not-allowed/.test(ev.error)) { SG.on = false; try { W.localStorage.setItem('axk.sesgor', '0'); } catch (e) {} var sb = sgRow.querySelector('.sg'); if (sb) sb.setAttribute('aria-pressed', 'false'); } };
            t.onend = function () { S.tanima = null; mik.classList.remove('on'); mik.textContent = 'Mikrofon'; balon(null); };
            t.start();
          } catch (e) { S.tanima = null; mik.classList.remove('on'); balon(null); }
        };
        var ttsAc = function () { if (TTS.on) return; TTS.on = true; try { W.localStorage.setItem('axk.tts', '1'); } catch (e) {} var tb = ov.querySelector('[data-k="tts"]'); if (tb) { tb.setAttribute('aria-pressed', 'true'); tb.textContent = 'Sesli açık'; } };
        /* hasta konuşmasını bitirince dinlemeye başla (kendi sesini duymasın diye sesin bitmesini bekler) */
        var dinleSonra = function () {
          if (!SG.on || dolu || !mik || S.tanima) return; var n = 0; clearInterval(S.sgT);
          S.sgT = setInterval(function () { if (!D.body.contains(f)) { clearInterval(S.sgT); return; } if ((W.speechSynthesis && (W.speechSynthesis.speaking || W.speechSynthesis.pending)) || n++ < 3) return; clearInterval(S.sgT); if (!S.tanima) mik.onclick(); }, 250);
        };
        var sgb = sgRow.querySelector('.sg');
        if (sgb) sgb.onclick = function () {
          SG.on = !SG.on; try { W.localStorage.setItem('axk.sesgor', SG.on ? '1' : '0'); } catch (e) {}
          sgb.setAttribute('aria-pressed', SG.on ? 'true' : 'false'); sgD.textContent = SG.on ? 'Açık: hasta konuşup bitirince mikrofon seni dinler.' : 'Kapalı: mikrofona dokunarak ya da yazarak sorabilirsin.';
          if (SG.on) { ttsAc(); dinleSonra(); } else { clearInterval(S.sgT); if (S.tanima) try { S.tanima.abort(); } catch (e) {} }
        };
        if (SG.on && SGV) { ttsAc(); dinleSonra(); }
        f.onsubmit = function (ev) {
          ev.preventDefault(); var q = inp.value.trim(); if (q.length < 3 || dolu) return;
          inp.disabled = true; Array.prototype.forEach.call(f.querySelectorAll('button'), function (b) { b.disabled = true; });
          S.serbest = S.serbest || { n: 0, isabet: 0, acik: 0, yon: 0, gecmis: [] }; var SS = S.serbest; SS.n++;
          var tur = W.AXFIZ.soruTuru(q); if (tur === 'acik') SS.acik++; else if (tur === 'yonlendirici') SS.yon++;
          var acikSec = a.secenek.filter(function (o) { return kullan.indexOf(o.id) < 0; });
          var yerel = W.AXFIZ.eslestir(q, acikSec);
          soyle('sen', q, function () {
            var bitti = false, cevapla = function (r) {
              if (bitti) return; bitti = true; clearTimeout(zt);
              var id = r && r.eslesen && r.eslesen.filter(function (x) { return acikSec.some(function (o) { return o.id === x; }); })[0];
              if (!id && !(r && r.cevap) && yerel) id = yerel.id;
              var o = id && a.secenek.filter(function (x) { return x.id === id; })[0];
              var cevap = (r && r.cevap) || (o ? o.cevap : 'Bunu tam anlayamadım; başka türlü sorar mısınız?');
              SS.gecmis.push({ q: q, a: cevap });
              var kim = (o && o.kim) || (sen.hasta.konusamaz && sen.refakat ? 'refakat' : 'hasta');
              if (o) { SS.isabet++; kullan.push(o.id); if (o.ifade || o.puan < 0) ifadeYap(o.ifade || 'uzgun', 3400); }
              soyle(kim, cevap, function () {
                if (o && (o.not || o.puan > 0)) not(o.not ? o.not.split('|')[0] : 'Anamnez', o.not ? (o.not.split('|')[1] || o.cevap) : o.cevap);
                else if (!o && r && r.cevap) not('Serbest soru', q + ' → ' + r.cevap);
                if (o) { var fb = o.geri || (o.puan >= 2 ? GENEL.iyi : o.puan < 0 ? GENEL.kotu : (o.puan > 0 ? '' : GENEL.bos)); if (fb) { var p2 = D.createElement('p'); p2.className = 'axk-fb ' + (o.puan >= 2 ? 'ok' : o.puan < 0 ? 'no' : ''); p2.innerHTML = '<b>' + X(KIM.mentor) + ':</b> ' + X(fb); panel.appendChild(p2); } }
                liste();
              });
            };
            var zt = setTimeout(function () { cevapla(null); }, 9000);
            if (opt.aiSor) {
              Promise.resolve(opt.aiSor({ hasta: { ad: sen.hasta.ad, hitap: sen.hasta.hitap, yas: sen.hasta.yas, cins: sen.hasta.cins }, baslik: sen.baslik, oda: sen.odaAd || sen.oda,
                secenek: a.secenek.map(function (o) { return { id: o.id, t: o.t, cevap: o.cevap, acik: kullan.indexOf(o.id) < 0 }; }), soru: q, gecmis: SS.gecmis.slice(-6) }))
                .then(function (r) { cevapla(r && (r.cevap || r.eslesen) ? r : null); }, function () { cevapla(null); });
            } else setTimeout(function () { cevapla(null); }, RM ? 0 : 500);
          });
        };
      };
      var tik = function (e) {
        var b = e.target.closest('[data-o]'); if (b && !b.disabled) {
          var o = a.secenek.filter(function (x) { return x.id === b.getAttribute('data-o'); })[0]; kullan.push(o.id);
          var son = function () {
            var fb = o.geri || (o.puan >= 2 ? GENEL.iyi : o.puan < 0 ? GENEL.kotu : (o.puan > 0 ? '' : GENEL.bos));
            if (fb) { var f = D.createElement('p'); f.className = 'axk-fb ' + (o.puan >= 2 ? 'ok' : o.puan < 0 ? 'no' : ''); f.innerHTML = '<b>' + X(KIM.mentor) + ':</b> ' + X(fb); panel.appendChild(f); }
            liste();
          };
          if (a.tip === 'sor') {
            soyle('sen', o.t, function () {
              setTimeout(function () {
                if (o.ifade || o.puan < 0) ifadeYap(o.ifade || 'uzgun', 3400);
                soyle(o.kim || (sen.hasta.konusamaz && sen.refakat ? 'refakat' : 'hasta'), o.cevap, function () { if (o.not || o.puan > 0) not(o.not ? o.not.split('|')[0] : 'Anamnez', o.not ? (o.not.split('|')[1] || o.cevap) : o.cevap); son(); });
              }, RM ? 0 : 260);
            });
          } else {
            if (o.anim && ANIM[o.anim]) ANIM[o.anim](o); else ANIM.hasta();
            if (o.vital) { Object.assign(vit, o.vital); if (FZ) { W.AXFIZ.ayarla(FZ, o.vital); fzCiz(); } MON.sonAlarm = o.alarm; vitalYaz(o.alarm); }
            tepki(o, o.sonuc);
            popup(o.t, o.deger || '');
            soyle(o.kim || 'anlatici', o.sonuc, function () { not(o.t, o.sonuc); son(); });
          }
          return;
        }
        if (e.target.closest('[data-k="bitti"]')) {
          S.sec[S.i] = kullan.slice();
          var kac = a.secenek.filter(function (x) { return (x.puan || 0) >= 2 && kullan.indexOf(x.id) < 0; });
          var msg = kac.length ? 'Atladığın önemli ' + (a.tip === 'sor' ? 'soru' : 'adım') + (kac.length > 1 ? 'lar' : '') + ': ' + kac.map(function (x) { return '“' + x.t + '”'; }).join(', ') + '.' : (a.tip === 'sor' ? 'Görüşmede kritik bilgilerin hepsini topladın.' : 'Gerekli değerlendirmelerin hepsini yaptın.');
          ANIM.mentor();
          soyle('mentor', (a.ozet ? a.ozet + ' ' : '') + msg, function () { devam().onclick = git; });
        }
      };
      panel.innerHTML = ''; if (a.giris) soyle('mentor', a.giris, liste); else liste();
    };
    var kararAdim = function (a) {
      var goster = function () {
        var w = D.createElement('div');
        w.innerHTML = '<div class="axk-h"><b>' + X(a.baslik || 'Klinik karar') + '</b><small>tek seçenek</small></div><div class="axk-ch">' + a.secenek.map(function (o, i) { return '<button type="button" data-c="' + i + '">' + X(o.t) + '</button>'; }).join('') + '</div>';
        panel.appendChild(w);
        w.addEventListener('click', function (e) {
          var b = e.target.closest('[data-c]'); if (!b || S.sec[S.i] != null) return;
          var i = +b.getAttribute('data-c'), o = a.secenek[i]; S.sec[S.i] = i;
          Array.prototype.forEach.call(w.querySelectorAll('[data-c]'), function (x, j) { x.disabled = true; if (a.secenek[j].dogru) x.classList.add('ok'); else if (j === i) x.classList.add('no'); });
          if (o.vital) { Object.assign(vit, o.vital); if (FZ) W.AXFIZ.ayarla(FZ, o.vital); MON.sonAlarm = o.alarm; vitalYaz(o.alarm); }
          if (FZ) { W.AXFIZ.karar(FZ, !!o.dogru); fzCiz(); }
          if (sen.oda !== 'ameliyathane' || sen.hasta.uyanik) ifadeYap(o.dogru ? 'rahat' : 'endise', 3000);
          ANIM.mentor();
          var f = D.createElement('p'); f.className = 'axk-fb ' + (o.dogru ? 'ok' : 'no'); f.innerHTML = '<b>' + X(KIM.mentor) + ':</b> ' + X(o.geri || (o.dogru ? 'Doğru.' : 'Bu seçenek uygun değil.')); panel.appendChild(f);
          devam().onclick = git;
        });
      };
      soyle(a.kim || 'mentor', a.soru, goster);
    };
    var devirAdim = function (a) {
      var R = puanla(sen, S.sec);
      var kutu = function () {
        if (!R.rows.length) { var r0 = D.createElement('div'); r0.className = 'axk-row'; r0.innerHTML = '<button type="button" class="axk-btn pri" data-k="devir">' + X(a.dugme || 'Kapat') + '</button>'; panel.appendChild(r0); r0.firstChild.onclick = function () { kapat(true); if (opt.onDevir) opt.onDevir(R, a.hedef); }; return; }
        var w = D.createElement('div'); w.className = 'axk-karne';
        w.innerHTML = '<div style="display:flex;align-items:baseline;gap:10px"><span class="p">' + R.puan + '</span><small>/ 100 · klinik görüşme puanı</small></div><ul style="margin:6px 0 0;padding-left:18px">' +
          R.rows.map(function (r) { return '<li>' + (r.ok ? '✓ ' : '• ') + X(r.t) + ': ' + r.got + ' / ' + r.max + (r.kacan.length ? ' <small>(kaçan: ' + X(r.kacan.slice(0, 3).join('; ')) + ')</small>' : '') + '</li>'; }).join('') + '</ul>';
        if (FZ) { R.guvenlik = W.AXFIZ.guvenlik(FZ); R.fizyo = { uygun: FZ.uygun, uygunsuz: FZ.uygunsuz, kritikSn: Math.round(FZ.kritikSn), news2: W.AXFIZ.news2(FZ) };
          w.innerHTML += '<p style="margin:8px 0 0"><b>Hasta güvenliği: ' + R.guvenlik + ' / 100</b> <small>· uygun müdahale ' + FZ.uygun + ', gereksiz ' + FZ.uygunsuz + (FZ.kritikSn ? ', kritikte ' + Math.round(FZ.kritikSn) + ' sn' : '') + ' · son NEWS2 ' + R.fizyo.news2 + '</small></p>'; }
        if (S.serbest && S.serbest.n) { var sb0 = S.serbest; w.innerHTML += '<p style="margin:6px 0 0"><b>İletişim:</b> <small>kendi sorduğun ' + sb0.n + ' sorudan ' + sb0.isabet + ' tanesi hedefi buldu; ' + sb0.acik + ' açık uçlu' + (sb0.yon ? ', ' + sb0.yon + ' yönlendirici' : '') + '. ' + (sb0.acik >= Math.ceil(sb0.n / 3) ? 'Açık uçlu başlangıçlar hastayı konuşturur, iyi.' : 'Görüşmeyi “Anlatır mısınız…”, “Nasıl başladı?” gibi açık uçlu sorularla aç.') + '</small></p>'; }
        panel.appendChild(w);
        var r = D.createElement('div'); r.className = 'axk-row';
        r.innerHTML = '<button type="button" class="axk-btn" data-k="tekrar">Baştan oyna</button><button type="button" class="axk-btn pri" data-k="devir">' + X(a.dugme || 'Devam') + '</button>';
        panel.appendChild(r);
        r.querySelector('[data-k="tekrar"]').onclick = function () { open(sen, opt); };
        var db = r.querySelector('[data-k="devir"]'); db.onclick = function () { kapat(true); if (opt.onDevir) opt.onDevir(R, a.hedef); };
        setTimeout(function () { try { db.focus({ preventScroll: true }); } catch (e) {} }, 30);
        if (opt.onSonuc) opt.onSonuc(R);
      };
      ANIM.mentor();
      soyle('mentor', a.metin, kutu);
    };
    var kapat = function (sessiz) {
      clearInterval(S.yaz); clearTimeout(S.pt); clearInterval(MON.jt); clearTimeout(IF.t); if (MON.raf) W.cancelAnimationFrame(MON.raf); clearInterval(FZK && FZK.iv); if (MU) MU.kapat(); if (S.tanima) try { S.tanima.abort(); } catch (e) {} if (W.speechSynthesis) W.speechSynthesis.cancel(); clearInterval(S.sgT); clearTimeout(BAK.z);
      D.removeEventListener('keydown', key, true);
      if (ov.parentNode) ov.parentNode.removeChild(ov);
      ACIK = null;
      if (prevFocus && prevFocus.focus) try { prevFocus.focus({ preventScroll: true }); } catch (e) {}
      if (!sessiz && opt.onKapat) opt.onKapat();
    };
    var key = function (e) {
      if (e.key === 'Escape') { e.preventDefault(); kapat(); return; }
      if (e.key === 'Tab') {
        var f = Array.prototype.filter.call(ov.querySelectorAll('button:not(:disabled)'), function (b) { return b.offsetParent !== null; });
        if (!f.length) return; var i = f.indexOf(D.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    };
    D.addEventListener('keydown', key, true);
    ov.querySelector('[data-k="x"]').onclick = function () { kapat(); };
    ov.querySelector('[data-k="not"]').onclick = function () { $('.axk-side').classList.toggle('on'); };
    var peb = ov.querySelector('[data-k="pe"]');
    if (peb) peb.onclick = function () {
      if (MU) { MU.kapat(); return; }
      var stage = $('.axk-stage'); peb.setAttribute('aria-pressed', 'true');
      MU = W.AXMUAYENE.ac(stage, {
        bulgu: W.AXFIZ.bulgular(sen), ten: sen.hasta.ten || TEN[0], cins: sen.hasta.cins,
        hr: function () { return (vit.nabiz || 80) + MON.ek; }, rr: function () { return vit.solunum || (FZ ? FZ.rr : 16); },
        onDinle: function (z, r) { not('Oskültasyon · ' + W.AXFIZ.BOLGE[z], r.metin); },
        onPalpe: function (z, r) { if (/^(sag|sol|epi)/.test(z)) not('Palpasyon · ' + W.AXFIZ.BOLGE[z], r.metin); if (r.agri) { ifadeYap('agri', 2600); MON.ek = r.siddet > 1 ? 14 : 8; vitalYaz(MON.sonAlarm); } },
        onKapat: function () { MU = null; peb.setAttribute('aria-pressed', 'false'); try { peb.focus({ preventScroll: true }); } catch (e) {} }
      });
    };
    var ttb = ov.querySelector('[data-k="tts"]');
    if (ttb) { var ttCiz = function () { ttb.setAttribute('aria-pressed', TTS.on ? 'true' : 'false'); ttb.textContent = TTS.on ? 'Sesli açık' : 'Sesli'; }; ttCiz(); ttb.onclick = function () { TTS.on = !TTS.on; try { W.localStorage.setItem('axk.tts', TTS.on ? '1' : '0'); } catch (e) {} if (!TTS.on && W.speechSynthesis) W.speechSynthesis.cancel(); ttCiz(); }; }
    var sb = ov.querySelector('[data-k="ses"]');
    if (sb) { var sesCiz = function () { sb.setAttribute('aria-pressed', MON.ses ? 'true' : 'false'); sb.textContent = MON.ses ? 'Ses açık' : 'Ses'; }; sesCiz(); sb.onclick = function () { MON.ses = !MON.ses; try { W.localStorage.setItem('axk.ses', MON.ses ? '1' : '0'); } catch (e) {} sesCiz(); if (MON.ses) bip(880, 0.08); }; }
    ACIK = { kapat: kapat, sen: sen };
    setTimeout(git, RM ? 0 : Math.max(500, giris()));
    setTimeout(function () { try { ov.querySelector('[data-k="x"]').focus({ preventScroll: true }); } catch (e) {} }, 40);
    return ACIK;
  };

  /* Acadex Medica bekleme salonu ve giriş aynı çizim dilini kullanır (labs/medica/medica.js) */
  api.kisi = kisi; api.yatan = yatan; api.KISI_CSS = KISI_CSS; api.cesit = cesit; api.yurut = yurut; api.ADIM = ADIM; api.TEN = TEN;
  api.open = open;
  api.acik = function () { return ACIK; };
  api.ODALAR = Object.keys(ODA);
  return api;
});
