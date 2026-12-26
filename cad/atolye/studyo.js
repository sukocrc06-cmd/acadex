/* ===================== PROJE STÜDYOSU · "Eskizden yapıya" (01.12.2026) =====================
   Her öğrenci sınırsız proje açar. Her proje tohumlu bir brief ile doğar (yapı tipi, şehir ve iklim, arsa, imar, program)
   ve dokuz evreden geçer: arsa analizi → kavram eskizi → kütle → ilişki şeması → plan şeması → aks ve taşıyıcı →
   kesit ve merdiven → imar kontrolü → pafta ve jüri. Her evre tuvalde yapılan bir görevdir; çıktısı projeye kaydedilir
   ve yandaki izometrik yapı öğrencinin kendi verisinden yeniden çizilir (arsa → eskiz → hacim → iskelet → cephe → ruhsat).
   Kayıt: localStorage acadex.atolye.studyo (K.st). Eski yedi duraklı kampanya "Kariyer yolu" sekmesinde korunur. */
(function () {
'use strict';
var A = window.ATL, U = A.U, $ = A.$, $$ = A.$$, X = A.X, K = A.K;

U.css(`
.st-pf{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:18px}
.st-kart{display:flex;flex-direction:column;text-align:left;padding:0;border-radius:20px;background:var(--kart);border:1.5px solid var(--line);overflow:hidden;transition:transform .25s var(--spring),box-shadow .25s;color:var(--ink)}
.st-kart:hover{transform:translateY(-5px);box-shadow:0 16px 40px rgba(14,33,64,.16)}
.st-kart .im{position:relative;background:linear-gradient(180deg,#EAF0F6,#F4F0E4);border-bottom:1px solid var(--line)}
.st-kart .im .st-yapi,.st-kart .im img{display:block;width:100%;height:auto;aspect-ratio:360/220;object-fit:cover}
.st-kart .im .ax-halka{position:absolute;width:54px;height:54px;color:var(--ink);right:10px;top:10px;background:var(--kart);border-radius:50%;box-shadow:0 4px 12px rgba(0,0,0,.12)}
.st-kart .bi{display:grid;gap:3px;padding:14px 16px 16px}
.st-kart .bi b{font:800 18px/1.2 var(--bas);color:var(--lac)}
.st-kart .bi small{color:var(--muted);font-size:13px}
.st-kart .bi em{font-style:normal;font:600 11px var(--mono);text-transform:uppercase;letter-spacing:.05em;color:var(--kir)}
.st-kart.yeni{align-items:center;justify-content:center;gap:10px;min-height:300px;border:2.5px dashed var(--lac3);background:repeating-linear-gradient(45deg,transparent 0 12px,rgba(22,50,92,.03) 12px 24px)}
.st-kart.yeni i{display:grid;place-items:center;width:64px;height:64px;border-radius:50%;background:var(--lac);color:#fff;font:800 34px var(--bas);font-style:normal;transition:transform .3s var(--spring)}
.st-kart.yeni:hover i{transform:rotate(90deg) scale(1.08)}
.st-kart.yeni b{font:800 19px var(--bas);color:var(--lac)}
.st-tip{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:12px 0}
.st-tip button{display:grid;gap:2px;text-align:left;padding:10px 12px;border-radius:12px;border:1.5px solid var(--line);background:#fff}
.st-tip button[aria-pressed=true]{border-color:var(--lac);background:#E8EEF7;box-shadow:inset 0 0 0 1px var(--lac)}
.st-tip b{font-size:14px}.st-tip small{font-size:11.5px;color:var(--muted)}
.st-p{display:grid;grid-template-columns:minmax(300px,400px) 1fr;gap:20px;max-width:1300px;margin:0 auto;align-items:start}
.st-yan{display:grid;gap:14px}
.st-kunye{padding:16px;border-radius:16px;background:var(--kart);border:1px solid var(--line)}
.st-kunye h3{font-size:22px;color:var(--lac);margin:2px 0 4px}
.st-kunye dl{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;margin:8px 0 0;font-size:13.5px}
.st-kunye dt{color:var(--muted)}.st-kunye dd{margin:0;font-weight:600}
.st-kunye details{margin-top:10px}.st-kunye summary{cursor:pointer;font-weight:600;color:var(--lac)}
.st-prog{width:100%;border-collapse:collapse;font-size:13px;margin-top:6px}
.st-prog td{padding:4px 6px;border-bottom:1px solid var(--line)}.st-prog td:last-child{text-align:right;font-family:var(--mono)}
.st-prog i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px}
.st-hik{font-family:var(--el);font-size:15.5px;line-height:1.45;color:var(--lac);background:#FFF8E2;border-left:4px solid var(--sari);padding:10px 12px;border-radius:0 10px 10px 0;margin:10px 0 0}
.st-ev{list-style:none;padding:0;margin:0;display:grid;gap:6px}
.st-ev button{width:100%;display:grid;grid-template-columns:38px 1fr auto;gap:10px;align-items:center;text-align:left;padding:9px 12px;border-radius:14px;border:1.5px solid var(--line);background:var(--kart);transition:transform .2s var(--spring),border-color .2s}
.st-ev button:hover:not(:disabled){transform:translateX(4px);border-color:var(--lac)}
.st-ev button:disabled{opacity:.5;cursor:not-allowed}
.st-ev i{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:var(--kag2);font:800 15px var(--bas);font-style:normal;color:var(--lac)}
.st-ev .ok i{background:var(--yes);color:#fff}.st-ev .simdi{border-color:var(--lac);box-shadow:0 6px 18px rgba(22,50,92,.12)}.st-ev .simdi i{background:var(--lac);color:#fff}
.st-ev b{display:block;font-size:14.5px}.st-ev small{color:var(--muted);font-size:12px}
.st-ev em{font:700 13px var(--mono);font-style:normal;color:var(--yes)}
.st-sah{position:sticky;top:12px;padding:16px;border-radius:20px;background:linear-gradient(180deg,#E3ECF5 0%,#F4F0E4 70%);border:1px solid var(--line)}
.st-sah .st-yapi{width:100%;height:auto;display:block}
.st-sah-a{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
.st-sah-a b{display:block;font:800 20px var(--bas);color:var(--lac)}
.st-evre-et{display:flex;gap:4px;flex-wrap:wrap;margin-top:8px}
.st-evre-et span{font:600 10.5px var(--mono);padding:3px 8px;border-radius:999px;background:rgba(22,50,92,.08);color:var(--muted)}
.st-evre-et span.on{background:var(--lac);color:#fff}
.st-eb{display:grid;grid-template-columns:auto 1fr;gap:6px 16px;align-items:start;max-width:1200px;margin:0 auto 14px}
.st-eb h2{color:var(--lac);font-size:28px;margin:0}.st-eb p{margin:2px 0 0;color:var(--muted)}
.st-eb details{grid-column:2;font-size:14px;background:var(--kart);border:1px solid var(--line);border-radius:12px;padding:8px 12px}
.st-eb summary{cursor:pointer;font-weight:600;color:var(--kir)}
.st-iki{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:16px;max-width:1200px;margin:0 auto;align-items:start}
.st-yanp{display:grid;gap:10px}
.st-q{padding:12px;border-radius:14px;background:var(--kart);border:1px solid var(--line)}
.st-q p{margin:0 0 8px;font-weight:600;font-size:14px}
.st-q button{display:block;width:100%;text-align:left;margin:4px 0;padding:8px 10px;border-radius:10px;border:1.5px solid var(--line);background:#fff;font-size:13px}
.st-q button[aria-pressed=true]{border-color:var(--lac);background:#E8EEF7}
.st-q button.iyi{border-color:var(--yes);background:#E4F3EA}.st-q button.zay{border-color:var(--kir);background:#FBE6E0}
.st-sonuc{max-width:1200px;margin:16px auto 0}
.st-son-in{display:flex;gap:18px;align-items:flex-start;padding:18px;border-radius:18px;background:var(--kart);border:2px solid var(--lac);animation:axBelir .5s var(--ease)}
.st-son-in ul{margin:6px 0;padding-left:0;list-style:none;font-size:14px}.st-son-in li{margin:3px 0}
.st-son-in li::before{content:'✓ ';color:var(--yes);font-weight:800}.st-son-in li.no::before{content:'✗ ';color:var(--kir)}
.st-svg{cursor:crosshair}
.st-blok{cursor:move}.st-tut{cursor:nwse-resize}
.st-kav{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}
.st-kav button{padding:8px;border-radius:10px;border:1.5px solid var(--line);background:#fff;text-align:left;font-size:12.5px}
.st-kav button b{display:block;font-size:14px}
.st-kav button[aria-pressed=true]{border-color:var(--kir);background:#FBEDE7}
.st-ta{width:100%;min-height:90px;padding:10px;border-radius:12px;border:1.5px solid var(--line);background:#fff;resize:vertical}
.st-lst{display:grid;gap:5px;max-height:360px;overflow:auto;padding-right:4px}
.st-lst button{display:grid;grid-template-columns:12px 1fr auto;gap:8px;align-items:center;text-align:left;padding:7px 10px;border-radius:10px;border:1.5px solid var(--line);background:#fff;font-size:13px}
.st-lst button.yer{opacity:.55}.st-lst button.sec{border-color:var(--lac);background:#E8EEF7;opacity:1}
.st-lst i{width:12px;height:12px;border-radius:3px}
.st-kat{display:flex;gap:6px;flex-wrap:wrap}
.st-kat button{padding:6px 12px;border-radius:999px;border:1.5px solid var(--line);background:var(--kart);font-weight:600;font-size:13px}
.st-kat button[aria-pressed=true]{background:var(--lac);border-color:var(--lac);color:#fff}
.st-bl{display:grid;gap:6px}
.st-bl div{display:grid;grid-template-columns:1fr auto auto auto auto;gap:6px;align-items:center;padding:6px 10px;border-radius:10px;background:var(--kart);border:1px solid var(--line);font-size:13px}
.st-bl button{min-width:30px;min-height:30px;border-radius:8px;border:1px solid var(--line);background:#fff}
.st-sis{display:grid;gap:6px}
.st-sis button{display:grid;text-align:left;padding:9px 12px;border-radius:12px;border:1.5px solid var(--line);background:#fff}
.st-sis button[aria-pressed=true]{border-color:var(--lac);background:#E8EEF7}
.st-sis small{color:var(--muted);font-size:12px}
.st-pafta{width:100%;height:auto;display:block;border-radius:6px;box-shadow:0 12px 40px rgba(14,33,64,.25);background:#fff}
.st-form{display:grid;gap:10px}
.st-form label{display:grid;grid-template-columns:1fr auto auto;gap:8px;align-items:center;padding:10px 12px;border-radius:12px;background:var(--kart);border:1px solid var(--line);font-size:14px}
.st-form label small{grid-column:1/-1;color:var(--muted);font-size:12px}
.st-muhur{animation:stMuhur .7s var(--spring) both;transform-origin:center;transform-box:fill-box}
@keyframes stMuhur{from{transform:scale(2.4) rotate(-20deg);opacity:0}to{transform:scale(1) rotate(-8deg);opacity:1}}
.st-vinc{animation:stVinc 6s ease-in-out infinite alternate;transform-origin:0 0}
@keyframes stVinc{to{transform:translateX(-14px)}}
@media (max-width:980px){.st-p,.st-iki{grid-template-columns:1fr}.st-sah{position:static}}
/* 26.12.2026 · 3B maket masası (studyo-3b.js) */
.st-kart .im img{animation:s3Gel .5s var(--ease)}@keyframes s3Gel{from{opacity:0}}
.s3-kap{position:relative;border-radius:16px;overflow:hidden;margin:12px 0 0;background:#DFE6EA}
.s3-kap.var{height:clamp(320px,56vh,560px)}.s3-kap.var>.st-yapi{display:none}
.s3-tuval{position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab;outline:0}.s3-tuval.tut{cursor:grabbing}
.s3-yuk,.s3-hud,.s3-et{z-index:2}
.s3-yuk{position:absolute;left:12px;bottom:12px;padding:5px 11px;border-radius:999px;background:rgba(14,33,64,.78);color:#fff;font:600 12px var(--mono)}
.s3-bar{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;margin-top:10px;font-size:13px;color:var(--ink)}
.s3-bar label{display:flex;align-items:center;gap:8px;flex:1 1 220px;min-width:0}.s3-bar input[type=range]{flex:1;min-width:80px;accent-color:#D9A23A}
.s3-bar output{min-width:104px;font:600 12.5px var(--mono);color:var(--muted)}
.s3-bar select{padding:7px 10px;border-radius:10px;border:1.5px solid var(--line);background:var(--kart);color:var(--ink);font:600 13px "Instrument Sans",sans-serif}
.s3-bar .at-btn{min-height:36px;padding:6px 12px}
.st-sonuc .s3-kap.var{height:clamp(260px,42vh,400px);margin:0 0 12px}
.s3-sek{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
.s3-sek button{padding:8px 13px;min-height:38px;border-radius:999px;border:1.5px solid var(--line);background:var(--kart);color:var(--ink);font-weight:600;font-size:13px}
.s3-sek button[aria-pressed=true]{background:#16325C;border-color:#16325C;color:#fff}.s3-sek button:disabled{opacity:.45}.s3-sek i{flex:1}
.s3-duz .s3-kap{margin:0}.s3-duz .s3-kap.var{height:clamp(340px,60vh,580px)}
.s3-hud{position:absolute;left:12px;top:12px;display:grid;gap:6px;width:min(230px,56%);padding:10px 12px;border-radius:12px;background:rgba(14,33,64,.8);color:#fff;font-size:12px;pointer-events:none}
.s3-hud div{display:grid;gap:3px}.s3-hud span{display:flex;justify-content:space-between;gap:8px}.s3-hud b{font:700 12px var(--mono)}
.s3-hud i{display:block;height:5px;border-radius:5px;background:rgba(255,255,255,.2);overflow:hidden}.s3-hud i::after{content:'';display:block;height:100%;width:var(--p);background:#4CC38A;transition:width .2s}
.s3-hud .no i::after{background:#FF6A4D}.s3-hud .no b{color:#FFB3A3}
.s3-et{position:absolute;transform:translate(-50%,-130%);padding:5px 10px;border-radius:8px;background:#16325C;color:#fff;font:700 12.5px var(--mono);white-space:nowrap;pointer-events:none;box-shadow:0 6px 18px rgba(0,0,0,.25)}
@media (max-width:640px){.s3-hud{width:176px;padding:7px 9px;gap:4px;font-size:10.5px;white-space:nowrap}.s3-hud b{font-size:10.5px}.s3-kap.var{height:clamp(270px,84vw,400px)}.s3-duz .s3-kap.var{height:clamp(320px,104vw,460px)}.st-sonuc .s3-kap.var{height:clamp(240px,72vw,320px)}}
/* koyu tema: --lac zeminle aynı ton; stüdyoda yazı ve seçili durum okunur kalsın */
body[data-tema="koyu"] .ax-sek button[aria-selected=true],body[data-tema="koyu"] .st-kat button[aria-pressed=true],body[data-tema="koyu"] .s3-sek button[aria-pressed=true]{background:#3F6FD8;border-color:#3F6FD8;color:#fff}
body[data-tema="koyu"] :is(.st-kart .bi b,.st-kart.yeni b,.st-kunye h3,.st-kunye summary,.st-sah-a b,.st-eb h2,.st-son-in b,.st-hik,.kr-ust h3,.kr-bol h3){color:#A9C4F0!important}
body[data-tema="koyu"] .st-kart.yeni{border-color:#3B557F}body[data-tema="koyu"] :is(.st-kart.yeni i,.st-ev .simdi i,.st-evre-et span.on){background:#3F6FD8;color:#fff}
body[data-tema="koyu"] .st-ev i{color:#A9C4F0}body[data-tema="koyu"] .st-ev .ok i{color:#fff}body[data-tema="koyu"] :is(.st-ev .simdi,.st-ev button:hover:not(:disabled),.st-son-in){border-color:#3F6FD8}
body[data-tema="koyu"] .st-sah{background:linear-gradient(180deg,#1B2740,#161D2B)}body[data-tema="koyu"] .st-hik{background:#2A2A22}
body[data-tema="koyu"] .ax-halka[style*="16325C"]{--hr:#7FA6E8!important}body[data-tema="koyu"] .st-bl b{filter:brightness(1.7)}
body[data-tema="koyu"] .ax-olc div.ok{background:#14291F}body[data-tema="koyu"] .ax-olc div.no{background:#2E1B18}
body[data-tema="koyu"] .st-evre-et span:not(.on){background:rgba(255,255,255,.07)}
body[data-tema="koyu"] :is(.st-tip button,.st-q button,.st-kav button,.st-lst button,.st-bl button,.st-sis button){background:#111722;color:var(--ink)}
body[data-tema="koyu"] :is(.st-tip button,.st-q button,.st-kav button,.st-sis button)[aria-pressed=true],body[data-tema="koyu"] .st-lst button.sec{background:#20345A;border-color:#3F6FD8;box-shadow:none}
body[data-tema="koyu"] .st-q button.iyi{background:#173A2A;border-color:#2E8A5A}body[data-tema="koyu"] .st-q button.zay{background:#45201C;border-color:#C8573A}
`);
/* 3B maket: yalnız gerekince iner; WebGL2 yoksa, dosya inmezse ya da bağlam koparsa izometrik çizim (yapi) yerinde kalır */
var U3 = null, U3S = null, AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'], YOL3 = (document.currentScript && document.currentScript.src || 'studyo.js').replace(/[^\/]*$/, '') + 'studyo-3b.js?v=1';
var gl2 = (function () { var v = null; return function () { if (v == null) { try { v = !!(window.WebGL2RenderingContext && document.createElement('canvas').getContext('webgl2')); } catch (e) { v = false; } } return v; }; })();
var u3 = function () { if (!U3S) U3S = !gl2() || !window.STGEO ? Promise.resolve(null) : import(YOL3).then(function (m) { U3 = m; return m; }, function (e) { if (window.console) console.warn('[stüdyo 3B]', e && e.message); return null; }); return U3S; };
/* kap içine maketi kurar; f(api) hazır olunca. oynat: açılınca canlandırılacak evre */
var maket = function (kap, p, o, f) {
  o = o || {}; if (!kap || !gl2()) return; var y = document.createElement('span'); y.className = 's3-yuk'; y.textContent = '3B maket hazırlanıyor…'; kap.appendChild(y); kap.classList.add('var');
  u3().then(function (m) { y.remove(); if (!kap.isConnected) return; var api = null; try { api = m && m.pano(kap, p, { kh: khOf(p), u: o.u, degis: o.degis, basla: o.basla, filmBitti: o.filmBitti, hata: function () { kap.classList.remove('var'); } }); } catch (e) { if (window.console) console.warn('[stüdyo 3B]', e); } if (!api) { kap.classList.remove('var'); return; } if (f) f(api); if (o.oynat) api.oynat(o.oynat); });
};

/* ---------------- veri: şehirler, iklim, yapı tipleri, taşıyıcı sistemler ---------------- */
var SEHIR = [['Diyarbakır', 'sk'], ['Şanlıurfa', 'sk'], ['Mardin', 'sk'], ['Antalya', 'sn'], ['Mersin', 'sn'], ['Adana', 'sn'], ['İstanbul', 'il'], ['İzmir', 'il'], ['Bursa', 'il'], ['Trabzon', 'il'], ['Ankara', 'ka'], ['Konya', 'ka'], ['Eskişehir', 'ka'], ['Erzurum', 'so'], ['Kars', 'so'], ['Sivas', 'so']];
var IKLIM = {
  sk: { ad: 'sıcak-kuru', st: 'Kompakt kütle, gölgeli avlu, ısıl kütlesi yüksek kalın duvar ve küçük açıklıklar; güneyde derin saçak.' },
  sn: { ad: 'sıcak-nemli', st: 'İnce ve dağınık kütle, çapraz havalandırma, geniş saçak ve hafif yapı; batı cephesinden kaçın.' },
  il: { ad: 'ılıman', st: 'Yaşama alanları güney ve güneydoğuya; batıda güneş kırıcı, orta kompaktlıkta kütle.' },
  ka: { ad: 'karasal', st: 'Kompakt kütle, güneyde kontrollü cam ile güneş kazancı; kuzeyde kapalı cephe ve güçlü yalıtım.' },
  so: { ad: 'soğuk', st: 'Çok kompakt kütle, kuzeyde çok küçük açıklık, giriş rüzgârlığı ve rüzgâr tamponu; güneye tam açık.' }
};
/* program satırı: [ad, m², zon, bayrak] · zon: giris | ortak | ozel | servis · bayrak: g güneş ister, i ıslak hacim, n kuzey ışığı */
var TIP = {
  konut: { ad: 'Müstakil konut', kisa: 'Evi', kh: 3.0, kat: [1, 2], ot: 0, ozet: '4 kişilik bir aile için bahçeli ev',
    hik: 'Dört kişilik bir aile; anne evden çalışıyor, çocuklar 8 ve 13 yaşında. Bahçeyle ilişki ve sessiz bir çalışma köşesi istiyorlar.',
    pr: [['Giriş ve hol', 8, 'giris'], ['Salon', 30, 'ortak', 'g'], ['Mutfak', 13, 'servis', 'i'], ['Yatak odası 1', 15, 'ozel', 'g'], ['Yatak odası 2', 12, 'ozel'], ['Yatak odası 3', 11, 'ozel'], ['Banyo', 7, 'servis', 'i'], ['WC', 3, 'servis', 'i'], ['Çalışma odası', 9, 'ozel', 'n'], ['Kiler', 4, 'servis']],
    rel: [[0, 1], [1, 2], [0, 7], [3, 6], [4, 6], [2, 9], [0, 8]] },
  kutuphane: { ad: 'Mahalle kütüphanesi', kisa: 'Kütüphanesi', kh: 4.0, kat: [1, 2], ot: 80, ozet: 'okuma salonu, çocuk bölümü ve kafeli kütüphane',
    hik: 'Belediye, okul çıkışı çocukların ve emeklilerin buluşacağı bir kütüphane istiyor. Okuma salonu sakin ve kuzey ışığı almalı; kafe sokağa açılmalı.',
    pr: [['Giriş holü', 40, 'giris'], ['Ödünç masası', 18, 'giris'], ['Okuma salonu', 150, 'ortak', 'n'], ['Çocuk bölümü', 70, 'ortak', 'g'], ['Grup çalışma odaları', 40, 'ozel'], ['Kitap deposu', 45, 'servis'], ['İdare', 24, 'ozel'], ['Kafe', 40, 'ortak', 'g'], ['WC', 22, 'servis', 'i'], ['Teknik hacim', 12, 'servis']],
    rel: [[0, 1], [1, 2], [1, 5], [0, 7], [0, 3], [2, 4], [0, 8], [6, 1]] },
  anaokulu: { ad: 'Anaokulu', kisa: 'Anaokulu', kh: 3.4, kat: [1, 2], ot: 120, ozet: 'üç sınıflı, bahçeli anaokulu',
    hik: 'Üç sınıflı bir anaokulu. Sınıflar güneşli bahçeye doğrudan çıkabilmeli; çocuk WC sınıflara yakın olmalı, mutfak servis girişinden beslenmeli.',
    pr: [['Giriş ve vestiyer', 30, 'giris'], ['Sınıf 1', 48, 'ortak', 'g'], ['Sınıf 2', 48, 'ortak', 'g'], ['Sınıf 3', 48, 'ortak', 'g'], ['Oyun salonu', 85, 'ortak', 'g'], ['Yemekhane', 45, 'ortak'], ['Mutfak', 24, 'servis', 'i'], ['Çocuk WC', 20, 'servis', 'i'], ['İdare', 20, 'ozel'], ['Revir', 12, 'ozel'], ['Personel WC', 6, 'servis', 'i']],
    rel: [[0, 4], [4, 1], [4, 2], [4, 3], [5, 6], [1, 7], [0, 8], [8, 9], [4, 5]] },
  atolye: { ad: 'Sanatçı atölyeleri', kisa: 'Atölyeleri', kh: 4.2, kat: [1, 2], ot: 100, ozet: 'üç atölye, sergi holü ve konuk odaları',
    hik: 'Bir vakıf genç sanatçılar için üç atölye ve iki konuk odası yaptırıyor. Atölyeler kuzey ışığı almalı; sergi holü halka açık olmalı.',
    pr: [['Sergi holü', 60, 'giris'], ['Atölye A', 45, 'ortak', 'n'], ['Atölye B', 45, 'ortak', 'n'], ['Atölye C', 45, 'ortak', 'n'], ['Ortak mutfak', 20, 'servis', 'i'], ['Malzeme deposu', 25, 'servis'], ['Konuk odası 1', 18, 'ozel', 'g'], ['Konuk odası 2', 18, 'ozel', 'g'], ['Banyo', 10, 'servis', 'i']],
    rel: [[0, 1], [0, 2], [0, 3], [1, 5], [4, 0], [6, 8], [7, 8]] },
  saglik: { ad: 'Aile sağlığı merkezi', kisa: 'Sağlık Merkezi', kh: 3.4, kat: [1, 2], ot: 60, ozet: 'muayene odaları ve bekleme salonu',
    hik: 'Üç hekimli bir aile sağlığı merkezi. Hasta akışı bekleme salonundan muayeneye kısa olmalı; aşı odası ayrı, personel alanı sakin olmalı.',
    pr: [['Giriş ve bekleme', 50, 'giris', 'g'], ['Muayene 1', 16, 'ozel'], ['Muayene 2', 16, 'ozel'], ['Muayene 3', 16, 'ozel'], ['Aşı ve enjeksiyon', 14, 'ozel'], ['Laboratuvar', 18, 'servis', 'i'], ['İlaç deposu', 12, 'servis'], ['Personel odası', 16, 'ozel', 'g'], ['WC', 15, 'servis', 'i'], ['Engelli WC', 5, 'servis', 'i'], ['Teknik hacim', 10, 'servis']],
    rel: [[0, 1], [0, 2], [0, 3], [0, 4], [4, 6], [0, 9], [0, 8], [5, 4]] },
  pavyon: { ad: 'Park pavyonu ve kafe', kisa: 'Pavyonu', kh: 4.0, kat: [1, 1], ot: 0, ozet: 'parkta kafe, sergi ve bilgi noktası',
    hik: 'Kent parkının ortasında bir kafe ve küçük sergi alanı. Yapı parkı ikiye bölmemeli; her yönden geçilebilir ve gölge veren bir saçağı olmalı.',
    pr: [['Kafe salonu', 80, 'ortak', 'g'], ['Mutfak', 25, 'servis', 'i'], ['Depo', 12, 'servis'], ['WC', 14, 'servis', 'i'], ['Bilgi noktası', 12, 'giris'], ['Sergi alanı', 50, 'ortak', 'n']],
    rel: [[0, 1], [1, 2], [0, 3], [4, 5], [4, 0]] },
  genclik: { ad: 'Gençlik merkezi', kisa: 'Gençlik Merkezi', kh: 4.0, kat: [2, 3], ot: 80, ozet: 'çok amaçlı salon, müzik ve dans stüdyoları',
    hik: 'Gençler için akşamları da açık bir merkez. Çok amaçlı salon ve dans stüdyosu gürültülü; bilgisayar ve atölye odaları sakin kalmalı.',
    pr: [['Giriş', 40, 'giris'], ['Çok amaçlı salon', 120, 'ortak'], ['Müzik odası', 30, 'ozel'], ['Dans stüdyosu', 60, 'ortak', 'n'], ['Atölye', 40, 'ozel', 'g'], ['Bilgisayar odası', 40, 'ozel', 'n'], ['Kafe', 40, 'ortak', 'g'], ['İdare', 20, 'ozel'], ['WC', 25, 'servis', 'i'], ['Soyunma', 24, 'servis', 'i']],
    rel: [[0, 1], [0, 6], [3, 9], [1, 2], [0, 7], [0, 8], [4, 5]] },
  galeri: { ad: 'Küçük müze ve galeri', kisa: 'Galerisi', kh: 4.5, kat: [1, 2], ot: 100, ozet: 'sürekli ve geçici sergi, eğitim atölyesi',
    hik: 'Kentin kil ve çömlek geleneğini anlatan küçük bir müze. Eserler doğrudan güneş görmemeli; depodan sergiye yük yolu kısa olmalı.',
    pr: [['Giriş holü', 40, 'giris'], ['Sürekli sergi', 140, 'ortak', 'n'], ['Geçici sergi', 85, 'ortak', 'n'], ['Eğitim atölyesi', 40, 'ozel', 'g'], ['Depo ve arşiv', 50, 'servis'], ['Müze dükkânı', 20, 'giris'], ['İdare', 20, 'ozel'], ['WC', 20, 'servis', 'i']],
    rel: [[0, 1], [1, 2], [2, 4], [0, 5], [0, 7], [0, 3], [6, 4]] },
  afet: { ad: 'Afet sonrası konut', kisa: 'Kalıcı Konutu', kh: 2.9, kat: [1, 1], ot: 0, ozet: 'hızlı kurulan, genişleyebilir 2+1',
    hik: 'Depremden sonra kalıcı konut: hızlı kurulmalı, aile büyüdükçe genişleyebilmeli ve ıslak hacimler tek bir tesisat duvarında toplanmalı.',
    pr: [['Giriş', 4, 'giris'], ['Yaşama ve mutfak', 22, 'ortak', 'g'], ['Yatak odası 1', 12, 'ozel', 'g'], ['Yatak odası 2', 9, 'ozel'], ['Banyo', 5, 'servis', 'i']],
    rel: [[0, 1], [1, 4], [2, 4], [0, 4]] },
  ofis: { ad: 'Ortak çalışma alanı', kisa: 'Çalışma Evi', kh: 3.6, kat: [1, 3], ot: 50, ozet: 'açık ofis, toplantı ve sessiz odalar',
    hik: 'Serbest çalışanlar için bir ortak çalışma alanı. Açık ofis gün ışığı almalı; telefon kabinleri ve sessiz odalar gürültüden uzak olmalı.',
    pr: [['Giriş ve resepsiyon', 25, 'giris'], ['Açık ofis', 140, 'ortak', 'n'], ['Toplantı 1', 20, 'ozel'], ['Toplantı 2', 20, 'ozel'], ['Sessiz odalar', 30, 'ozel'], ['Mutfak ve dinlenme', 40, 'ortak', 'g'], ['WC', 18, 'servis', 'i'], ['Depo', 10, 'servis'], ['Telefon kabinleri', 8, 'ozel']],
    rel: [[0, 1], [1, 2], [1, 3], [1, 5], [1, 8], [0, 6], [4, 1]] }
};
/* 02.12.2026 · yeni yapı tipleri ve önerilen zorluk (sv) */
var YENI = {
  durak: { sv: 'kolay', ad: 'Otobüs durağı ve bekleme', kisa: 'Durağı', kh: 3.2, kat: [1, 1], ot: 0, ozet: 'gölgeli bekleme, bilet ve WC', hik: 'Şehirlerarası yolda küçük bir durak: yolcular yağmurdan ve güneşten korunmalı, bilet gişesi ve WC olmalı; gece de güvenli görünmeli.', pr: [['Bekleme alanı', 30, 'ortak', 'g'], ['Bilet gişesi', 8, 'giris'], ['WC', 8, 'servis', 'i'], ['Depo', 4, 'servis']], rel: [[0, 1], [0, 2], [1, 3]] },
  kiosk: { sv: 'kolay', ad: 'Çiçekçi ve gazete kiosku', kisa: 'Kiosku', kh: 3.0, kat: [1, 1], ot: 0, ozet: 'meydanda küçük satış birimi', hik: 'Bir meydan köşesinde çiçekçi ve gazete kiosku. Sabah açılıp akşam tamamen kapanabilmeli; vitrin meydana bakmalı.', pr: [['Satış alanı', 14, 'ortak', 'g'], ['Hazırlık ve su', 5, 'servis', 'i'], ['Depo', 4, 'servis']], rel: [[0, 1], [1, 2]] },
  kirevi: { sv: 'kolay', ad: 'Bağ evi', kisa: 'Bağ Evi', kh: 2.9, kat: [1, 1], ot: 0, ozet: 'hafta sonu evi, ocak ve sundurma', hik: 'Bir bağın içinde hafta sonları kullanılan küçük bir ev. Ocak başında oturulacak bir yaşama alanı ve gölgeli bir sundurma isteniyor.', pr: [['Yaşama ve ocak', 24, 'ortak', 'g'], ['Yatak odası', 11, 'ozel'], ['Banyo', 5, 'servis', 'i'], ['Mutfak nişi', 6, 'servis', 'i'], ['Depo ve alet', 6, 'servis']], rel: [[0, 3], [0, 1], [1, 2], [3, 2]] },
  kafe: { sv: 'kolay', ad: 'Sahil kafesi', kisa: 'Kafesi', kh: 3.6, kat: [1, 1], ot: 0, ozet: 'denize bakan kafe ve teras', hik: 'Bir sahil yolunda kafe. Salon denize ve batıya açılmalı ama akşam güneşinden korunmalı; servis girişi müşteri girişinden ayrı olmalı.', pr: [['Kafe salonu', 60, 'ortak', 'g'], ['Bar', 12, 'giris'], ['Mutfak', 20, 'servis', 'i'], ['WC', 12, 'servis', 'i'], ['Depo', 8, 'servis']], rel: [[0, 1], [1, 2], [2, 4], [0, 3]] },
  gozlem: { sv: 'kolay', ad: 'Doğa gözlem evi', kisa: 'Gözlem Evi', kh: 3.0, kat: [1, 2], ot: 0, ozet: 'kuş gözlem odası ve küçük sergi', hik: 'Bir sulak alanın kıyısında kuş gözlem evi: gözlem odası sessiz ve manzaraya dönük, küçük bir sergi ve rehber odası var.', pr: [['Gözlem odası', 24, 'ortak', 'n'], ['Sergi', 20, 'giris'], ['Rehber odası', 10, 'ozel'], ['WC', 6, 'servis', 'i']], rel: [[1, 0], [1, 2], [1, 3]] },
  okul: { sv: 'orta', ad: 'İlkokul', kisa: 'İlkokulu', kh: 3.6, kat: [2, 3], ot: 150, ozet: '8 derslik, çok amaçlı salon, kantin', hik: 'Mahalle ilkokulu: derslikler güneşli ve sessiz olmalı, çok amaçlı salon velilere ayrı girişle açılabilmeli, bahçe dersliklerden görülmeli.', pr: [['Giriş holü', 50, 'giris'], ['Derslik 1–4', 200, 'ortak', 'g'], ['Derslik 5–8', 200, 'ortak', 'g'], ['Çok amaçlı salon', 150, 'ortak'], ['Kütüphane', 60, 'ozel', 'n'], ['Öğretmenler odası', 40, 'ozel'], ['İdare', 40, 'ozel'], ['Kantin', 40, 'ortak'], ['WC', 50, 'servis', 'i'], ['Teknik hacim', 30, 'servis']], rel: [[0, 1], [0, 3], [0, 6], [6, 5], [1, 2], [0, 7], [1, 8], [3, 7]] },
  otel: { sv: 'orta', ad: 'Butik otel', kisa: 'Oteli', kh: 3.3, kat: [2, 4], ot: 60, ozet: '12 odalı otel, lobi ve restoran', hik: 'Tarihi bir sokakta 12 odalı butik otel. Odalar sessiz arka bahçeye bakmalı; restoran sokağa açılabilir, servis koridoru misafirden ayrı olmalı.', pr: [['Lobi ve resepsiyon', 50, 'giris'], ['Restoran', 80, 'ortak', 'g'], ['Mutfak', 35, 'servis', 'i'], ['Odalar 1–6', 160, 'ozel', 'g'], ['Odalar 7–12', 160, 'ozel', 'g'], ['Personel', 25, 'servis'], ['Çamaşırhane', 15, 'servis', 'i'], ['Teknik hacim', 20, 'servis']], rel: [[0, 1], [1, 2], [2, 5], [0, 3], [3, 4], [5, 6]] },
  spor: { sv: 'orta', ad: 'Semt spor salonu', kisa: 'Spor Salonu', kh: 7.0, kat: [1, 1], ot: 60, ozet: 'basketbol salonu, soyunma, tribün', hik: 'Basketbol oynanabilen bir salon ve küçük tribün. Büyük açıklık kolonsuz geçilmeli; soyunma odaları salona doğrudan açılmalı.', pr: [['Oyun salonu', 600, 'ortak', 'n'], ['Tribün', 80, 'ortak'], ['Giriş ve fuaye', 50, 'giris'], ['Soyunma A', 40, 'servis', 'i'], ['Soyunma B', 40, 'servis', 'i'], ['Hakem ve antrenör', 15, 'ozel'], ['Malzeme deposu', 30, 'servis'], ['WC', 25, 'servis', 'i']], rel: [[2, 1], [0, 3], [0, 4], [0, 6], [2, 7], [0, 5]] },
  belediye: { sv: 'orta', ad: 'Mahalle hizmet binası', kisa: 'Hizmet Binası', kh: 3.4, kat: [2, 3], ot: 60, ozet: 'muhtarlık, danışma, toplantı salonu', hik: 'Muhtarlık, belediye danışma birimi ve mahalle toplantı salonu bir arada. Halkın girdiği bölüm açık ve erişilebilir, ofisler sakin olmalı.', pr: [['Giriş ve bekleme', 50, 'giris', 'g'], ['Danışma', 30, 'giris'], ['Muhtarlık', 30, 'ozel'], ['Ofisler', 80, 'ozel', 'n'], ['Toplantı salonu', 90, 'ortak'], ['Arşiv', 25, 'servis'], ['WC', 25, 'servis', 'i'], ['Çay ocağı', 10, 'servis', 'i']], rel: [[0, 1], [0, 4], [1, 2], [2, 3], [3, 5], [0, 6], [4, 7]] },
  yurt: { sv: 'orta', ad: 'Öğrenci yurdu', kisa: 'Yurdu', kh: 3.1, kat: [3, 4], ot: 80, ozet: '40 kişilik yurt, ortak mutfak ve çalışma salonu', hik: 'Kampüs yanında 40 kişilik yurt. Odalar ikişer kişilik; her katta ortak mutfak ve çalışma köşesi istenen bir program.', pr: [['Giriş ve kontrol', 30, 'giris'], ['Odalar (kat 1)', 180, 'ozel', 'g'], ['Odalar (kat 2)', 180, 'ozel', 'g'], ['Ortak mutfak', 40, 'servis', 'i'], ['Çalışma salonu', 60, 'ortak', 'n'], ['Çamaşırhane', 20, 'servis', 'i'], ['WC ve duş', 60, 'servis', 'i'], ['Yönetici', 15, 'ozel']], rel: [[0, 7], [0, 4], [1, 6], [2, 6], [3, 4], [5, 6]] },
  pazar: { sv: 'orta', ad: 'Kapalı semt pazarı', kisa: 'Pazarı', kh: 6.0, kat: [1, 1], ot: 40, ozet: 'tezgâh alanı, soğuk oda, yükleme', hik: 'Haftanın üç günü kurulan pazarın kapalı hâli. Diğer günlerde meydan gibi kullanılmalı; yükleme ve atık müşteriden ayrı olmalı.', pr: [['Tezgâh alanı', 500, 'ortak', 'n'], ['Giriş meydanı', 80, 'giris'], ['Soğuk oda', 30, 'servis'], ['Yükleme', 60, 'servis'], ['Atık', 20, 'servis'], ['Yönetim', 20, 'ozel'], ['WC', 30, 'servis', 'i']], rel: [[1, 0], [0, 3], [3, 2], [3, 4], [1, 5], [1, 6]] },
  poliklinik: { sv: 'zor', ad: 'Semt polikliniği', kisa: 'Polikliniği', kh: 3.8, kat: [2, 3], ot: 50, ozet: 'poliklinikler, görüntüleme, acil müdahale', hik: 'Beş branşlı semt polikliniği. Hasta, personel ve malzeme akışları ayrılmalı; acil müdahale odası ambulans girişine doğrudan bağlanmalı, görüntüleme bölümü radyasyon için ayrı tutulmalı.', pr: [['Ana giriş ve bekleme', 90, 'giris', 'g'], ['Kayıt ve danışma', 30, 'giris'], ['Poliklinik odaları', 160, 'ozel'], ['Acil müdahale', 50, 'ozel'], ['Görüntüleme', 60, 'ozel'], ['Laboratuvar', 40, 'servis', 'i'], ['Eczane', 25, 'giris'], ['Personel alanı', 50, 'servis'], ['Temiz–kirli depo', 30, 'servis'], ['WC', 40, 'servis', 'i'], ['Teknik hacim', 40, 'servis']], rel: [[0, 1], [1, 2], [0, 6], [3, 0], [2, 4], [2, 5], [7, 8], [0, 9]] },
  kultur: { sv: 'zor', ad: 'Kültür merkezi', kisa: 'Kültür Merkezi', kh: 4.5, kat: [2, 3], ot: 40, ozet: '400 kişilik salon, sergi, atölyeler', hik: 'İlçenin kültür merkezi: 400 kişilik çok amaçlı salon, sergi, atölyeler ve kafe. Salonun sahne arkası ve yükleme girişi kamusal girişten ayrılmalı; fuaye meydanla birleşmeli.', pr: [['Fuaye', 200, 'giris', 'g'], ['Salon (400 kişi)', 450, 'ortak'], ['Sahne ve sahne arkası', 150, 'servis'], ['Sergi salonu', 200, 'ortak', 'n'], ['Atölyeler', 150, 'ozel', 'n'], ['Kafe', 80, 'ortak', 'g'], ['İdare', 60, 'ozel'], ['WC', 60, 'servis', 'i'], ['Teknik ve depo', 100, 'servis']], rel: [[0, 1], [1, 2], [2, 8], [0, 3], [0, 5], [0, 7], [3, 4], [0, 6]] },
  fabrika: { sv: 'zor', ad: 'Eski fabrikanın yeniden işlevlendirilmesi', kisa: 'Fabrika Kampüsü', kh: 5.0, kat: [1, 2], ot: 60, ozet: 'tescilli fabrikada tasarım okulu', hik: 'Tescilli bir dokuma fabrikası tasarım okuluna dönüşüyor. Kuzey ışıklı şed çatılı hol korunmalı; yeni ekler eskiyle bilinçli bir ilişki kurmalı (koruma kurulu onayı gerekir).', pr: [['Şed çatılı atölye holü', 400, 'ortak', 'n'], ['Stüdyolar', 240, 'ozel', 'n'], ['Sergi ve jüri', 120, 'ortak'], ['Kütüphane', 100, 'ozel', 'n'], ['Kafeterya', 80, 'ortak', 'g'], ['Giriş ve fuaye', 60, 'giris'], ['İdare', 50, 'ozel'], ['WC', 50, 'servis', 'i'], ['Model atölyesi', 80, 'servis']], rel: [[5, 0], [0, 1], [0, 2], [5, 4], [5, 6], [1, 8], [3, 1], [5, 7]] },
  toplukonut: { sv: 'zor', ad: 'Toplu konut bloğu', kisa: 'Konut Bloğu', kh: 3.0, kat: [4, 5], ot: 0, ozet: '16 daire, çekirdek, ortak bahçe', hik: 'Kentsel dönüşüm alanında 16 daireli blok: 2+1 ve 3+1 daireler, deprem dayanımı yüksek düzenli bir taşıyıcı sistem ve ortak bahçe isteniyor.', pr: [['Giriş holü', 25, 'giris'], ['Merdiven ve asansör çekirdeği', 30, 'servis'], ['Daireler 1–4', 380, 'ozel', 'g'], ['Daireler 5–8', 380, 'ozel', 'g'], ['Daireler 9–12', 380, 'ozel', 'g'], ['Daireler 13–16', 380, 'ozel', 'g'], ['Sığınak ve depo', 60, 'servis'], ['Teknik hacim', 25, 'servis']], rel: [[0, 1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [6, 7]] },
  karma: { sv: 'zor', ad: 'Karma kullanım: çarşı ve konut', kisa: 'Çarşı Konutları', kh: 3.4, kat: [3, 5], ot: 70, ozet: 'zemin dükkânlar, üstte konut, ortak avlu', hik: 'Ana cadde üstünde zemin katı dükkân, üst katları konut olan karma bir yapı. Dükkânlar sokağı canlandırmalı; konut girişi ve avlusu ticari hareketten ayrılmalı.', pr: [['Dükkânlar', 300, 'ortak', 'g'], ['Konut girişi', 25, 'giris'], ['Ortak avlu', 120, 'ortak', 'g'], ['Daireler (kat 1)', 300, 'ozel', 'g'], ['Daireler (kat 2)', 300, 'ozel', 'g'], ['Merdiven çekirdeği', 30, 'servis'], ['Atık ve depo', 30, 'servis'], ['Teknik hacim', 25, 'servis']], rel: [[1, 5], [1, 2], [5, 3], [3, 4], [0, 6], [2, 3]] },
  kampus: { sv: 'zor', ad: 'Meslek yüksekokulu', kisa: 'Yüksekokulu', kh: 4.0, kat: [3, 4], ot: 60, ozet: 'derslikler, laboratuvarlar, amfi, kafeterya', hik: 'Bir meslek yüksekokulu: derslik ve laboratuvarlar, 200 kişilik amfi, kütüphane ve kafeterya. Laboratuvarların tesisatı ve havalandırması, dersliklerin gün ışığı birlikte çözülmeli.', pr: [['Giriş holü', 100, 'giris'], ['Derslikler', 400, 'ortak', 'g'], ['Laboratuvarlar', 300, 'ozel', 'n'], ['Amfi (200 kişi)', 220, 'ortak'], ['Kütüphane', 150, 'ozel', 'n'], ['Kafeterya', 150, 'ortak', 'g'], ['Akademik ofisler', 160, 'ozel'], ['İdare', 80, 'ozel'], ['WC', 80, 'servis', 'i'], ['Teknik hacim', 80, 'servis']], rel: [[0, 3], [0, 5], [0, 7], [1, 2], [6, 1], [0, 4], [2, 9], [0, 8]] }
};
Object.keys(YENI).forEach(function (k) { TIP[k] = YENI[k]; });
[['konut', 'kolay'], ['afet', 'kolay'], ['pavyon', 'kolay'], ['atolye', 'orta'], ['anaokulu', 'orta'], ['saglik', 'orta'], ['ofis', 'orta'], ['kutuphane', 'orta'], ['genclik', 'zor'], ['galeri', 'zor']].forEach(function (x) { TIP[x[0]].sv = x[1]; });
var ZOR = { kolay: { ad: 'Kolay', tol: 1.6, renk: '#2E8A5A', f: .75, not: 'küçük program, düz arsa, geniş toleranslar' }, orta: { ad: 'Orta', tol: 1, renk: '#D9A23A', f: 1, not: 'standart brief ve toleranslar' }, zor: { ad: 'Zor', tol: .7, renk: '#C8573A', f: 1.35, not: 'köşe parsel, korunan ağaç, eğim, yangın hesabı, dar tolerans' } };
var zr = function (p) { return p.zorluk || (p.olcek === 'buyuk' ? 'zor' : 'orta'); };
var tl = function (p) { return ZOR[zr(p)].tol; };
var ADLAR = ['Çınaraltı', 'Yamaç', 'Avlu', 'Rüzgârlı', 'Kuzey Bahçe', 'Bağlar', 'Taşmektep', 'Kıyı', 'Değirmen', 'Asmalı', 'Narlı', 'Sarnıç', 'Ilgın', 'Köprübaşı'];
var ZON = { giris: ['#D9A23A', 'giriş'], ortak: ['#C8573A', 'ortak'], ozel: ['#2E5E78', 'özel'], servis: ['#4E7A4A', 'servis'] };
var YON = { K: 'kuzey', G: 'güney', D: 'doğu', B: 'batı' };
var SIS = {
  ba: { ad: 'Betonarme çerçeve', ac: [4, 7.5], kat: [1, 8], h: 12, dos: 30, neden: 'Orta açıklıklar ve birkaç kat için ekonomik ve yaygın; deprem yüküne göre süneklik düzeyi yüksek tasarlanabilir.' },
  bp: { ad: 'Betonarme çerçeve ve perde', ac: [4, 8], kat: [2, 30], h: 12, dos: 30, neden: 'Perde duvarlar yatay deprem yükünü taşır ve katlar arası ötelenmeyi sınırlar; çok katlı yapıda güvenlidir.' },
  ce: { ad: 'Çelik çerçeve', ac: [6, 12], kat: [1, 20], h: 20, dos: 35, neden: 'Geniş açıklık, hafiflik ve hızlı montaj; salon gibi büyük mekânları kolonsuz geçmek için uygundur.' },
  ah: { ad: 'Ahşap kolon-kiriş / CLT', ac: [3, 6], kat: [1, 4], h: 15, dos: 25, neden: 'Hafif, karbon depolayan, prefabrik üretime uygun; az katlı ve orta açıklıklı yapılar için.' },
  yi: { ad: 'Yığma (taşıyıcı duvar)', ac: [3, 5], kat: [1, 2], h: 12, dos: 30, neden: 'Küçük ve az katlı yapılarda yerel malzemeyle ekonomik; ancak açıklık, boşluk oranı ve kat sayısı sınırlıdır.' }
};
var KAV = [['avlu', 'Avlu', 'mekânlar bir iç boşluğun etrafında toplanır'], ['esik', 'Eşik', 'dışarıdan içeriye katmanlı geçiş'], ['kabuk', 'Kabuk', 'tek bir örtü altında akan mekân'], ['teras', 'Teraslanma', 'kütle eğimle basamaklanır'], ['kopru', 'Köprü', 'iki kütle bir bağlantıyla birleşir'], ['cerceve', 'Çerçeve', 'manzara bir çerçeveyle yakalanır'], ['koy', 'Parçalı köy', 'küçük kütleler bir sokak çevresinde'], ['kesisim', 'Kesişim', 'iki eksen ya da kütle kesişir']];

var EV = [
  { id: 'arsa', ad: 'Arsa analizi', alt: 'yapı yaklaşma sınırı, yön ve iklim', ne: 'İmar durumundaki çekme mesafelerini arsaya uygula: yapı yaklaşma sınırını sürükleyerek çiz. Sonra yön ve iklim sorularını cevapla.', neden: 'Her proje arsayı okumakla başlar. Çekme mesafelerini yanlış uygulayan proje ruhsat alamaz; yönü ve iklimi okumayan proje ise yıl boyu fazla enerji harcar.' },
  { id: 'kavram', ad: 'Kavram eskizi', alt: 'serbest el fikir ve kavram cümlesi', ne: 'Arsanın üstüne serbest elle fikir eskizini çiz, bir kavram seç ve onu tek cümleyle anlat.', neden: 'Jüri önce fikri sorar. Güçlü bir kavram, sonraki bütün kararları (kütle, plan, cephe) birbirine bağlayan iplik olur.' },
  { id: 'kutle', ad: 'Kütle', alt: 'TAKS, KAKS, yükseklik ve program', ne: 'Yapı yaklaşma sınırının içine sürükleyerek kütle blokları çiz ve kat sayılarını ver. Taban alanı TAKS sınırını, toplam alan KAKS sınırını aşmamalı, programı da karşılamalı.', neden: 'Kütle, programın arsaya sığdığı ilk üç boyutlu karardır. İmar sınırları ile programın gerektirdiği alan burada karşılaşır.' },
  { id: 'ilis', ad: 'İlişki şeması', alt: 'balon diyagramı ve zonlama', ne: 'Mekân balonlarını sürükle. İstenen komşulukları (kesikli çizgiler) birbirine yaklaştır; güneş isteyen mekânları güneye, aynı zondakileri bir araya topla.', neden: 'Plan çizmeden önce mekânlar arası ilişkiyi çözmek, sonradan duvar yıkmaktan çok daha ucuzdur. Balon diyagramı planın iskeletidir.' },
  { id: 'plan', ad: 'Plan şeması', alt: 'mekânları kat planına yerleştir', ne: 'Listeden mekânlara dokunup kat planına yerleştir, sürükle, çift tıklayıp döndür. Mekânlar kütlenin içinde kalmalı ve çakışmamalı; komşulukları, güneşi ve ıslak hacimleri gözet.', neden: 'Balon diyagramı ölçeksizdir; plan şeması aynı ilişkileri gerçek metrekarelerle kurar. İlk kez "sığıyor mu?" sorusunun cevabını görürsün.' },
  { id: 'aks', ad: 'Aks ve taşıyıcı', alt: 'taşıyıcı sistem ve aks aralığı', ne: 'Bir taşıyıcı sistem seç ve aks sayılarını ayarla. Açıklıklar sistemin ekonomik aralığında, iki yöndeki açıklıklar birbirine yakın olmalı.', neden: 'Aks düzeni planı, cepheyi ve maliyeti belirler. Düzenli ve dengeli aks, depremde de daha iyi davranan bir yapı demektir.' },
  { id: 'kesit', ad: 'Kesit ve merdiven', alt: 'kat yüksekliği, rıht ve basamak', ne: 'Kat yüksekliğini, rıht sayısını ve basamak genişliğini ayarla. Merdiven Blondel bağıntısına (2r + a = 60–64 cm) ve yönetmelik sınırlarına uymalı.', neden: 'Kesit, planda görünmeyen üçüncü boyutu anlatır. Merdiven hesabı her jürinin ve her şantiyenin ilk sorduğu şeydir.' },
  { id: 'imar', ad: 'İmar kontrolü', alt: 'taban alanı, emsal, otopark, rampa', ne: 'Kendi projenin değerlerini hesapla ve yaz. Sistem cevaplarını ve projenin imar uygunluğunu kontrol eder.', neden: 'Ruhsat başvurusunda belediye bu hesapları satır satır kontrol eder. Mimar bu hesabı başkasına bırakmaz.' },
  { id: 'juri', ad: 'Pafta ve jüri', alt: 'paftanı as, jüriye savun', ne: 'Paftan kendiliğinden dizildi: vaziyet, plan, kesit, aksonometri ve kavram eskizi. Jürinin dört sorusunu cevapla.', neden: 'Proje anlatılmadıkça yarımdır. Jüri, kararlarının arkasındaki gerekçeyi duymak ister.' }
];

/* ---------------- yardımcı hesaplar ---------------- */
var snap = function (v, a) { a = a || .5; return Math.round(v / a) * a; };
var tr = U.tr;
var yyDogru = function (p) { var a = p.arsa, s = a.cek; return [s.B, s.K, a.G - s.D, a.D - s.G]; };
var bloklar = function (p) { return (p.ev.kutle && p.ev.kutle.B) || []; };
var katSay = function (B) { return B.reduce(function (m, b) { return Math.max(m, b.kat); }, 0); };
var khOf = function (p) { return (p.ev.kesit && p.ev.kesit.kh) || TIP[p.tip].kh; };
var icinde = function (b, x, y, e) { e = e || 0; return x >= b.x - e && x <= b.x + b.w + e && y >= b.y - e && y <= b.y + b.d + e; };
/* birleşim alanı (çakışan bloklar bir kez sayılır): 0,25 m hücre örneklemesi */
var alanKat = function (B, f) {
  var L = B.filter(function (b) { return b.kat > f; }); if (!L.length) return 0;
  var x0 = Math.min.apply(null, L.map(function (b) { return b.x; })), x1 = Math.max.apply(null, L.map(function (b) { return b.x + b.w; })), y0 = Math.min.apply(null, L.map(function (b) { return b.y; })), y1 = Math.max.apply(null, L.map(function (b) { return b.y + b.d; }));
  var n = 0, st = .25;
  for (var x = x0 + st / 2; x < x1; x += st) for (var y = y0 + st / 2; y < y1; y += st) { for (var i = 0; i < L.length; i++) if (icinde(L[i], x, y)) { n++; break; } }
  return n * st * st;
};
var taban = function (B) { return alanKat(B, 0); };
var insaat = function (B) { var t = 0, k = katSay(B); for (var f = 0; f < k; f++) t += alanKat(B, f); return t; };
var netAlan = function (p) { return p.prog.reduce(function (s, x) { return s + x.m; }, 0); };
var brutAlan = function (p) { return Math.round(netAlan(p) * 1.2); };
var otopark = function (p, ins) { var T = TIP[p.tip]; return T.ot ? Math.ceil(ins / T.ot) : 1; };
var agacCak = function (B, a) { var g = a.agac; return !!g && B.some(function (b) { var qx = Math.max(b.x, Math.min(g.x, b.x + b.w)), qy = Math.max(b.y, Math.min(g.y, b.y + b.d)); return Math.hypot(g.x - qx, g.y - qy) < g.r; }); };
var tamam = function (p) { return EV.filter(function (e) { return p.ev[e.id]; }).length; };
var ort = function (p) { var L = EV.filter(function (e) { return p.ev[e.id]; }); return L.length ? Math.round(L.reduce(function (s, e) { return s + p.ev[e.id].p; }, 0) / L.length) : 0; };
var acik = function (p, i) { return i === 0 || !!p.ev[EV[i].id] || !!p.ev[EV[i - 1].id]; };
var kaydet = function () { A.kaydet(); A.ustCiz(); };

/* ---------------- yeni proje (tohumlu brief) ---------------- */
var yeniProje = function (tipId, zorluk) {
  var seed = Date.now().toString(36) + Math.random().toString(36).slice(2, 7), r = U.rng(seed), RR = function (a, b) { return a + r() * (b - a); };
  if (!TIP[tipId]) tipId = U.sec(Object.keys(TIP).filter(function (k) { return !zorluk || TIP[k].sv === zorluk; }), r);
  var T = TIP[tipId]; zorluk = ZOR[zorluk] ? zorluk : (T.sv || 'orta'); var Z = ZOR[zorluk], zor = zorluk === 'zor', kolay = zorluk === 'kolay';
  var prog = T.pr.map(function (x) { return { ad: x[0], m: Math.max(3, Math.round(x[1] * Z.f * RR(.9, 1.15))), z: x[2], f: x[3] || '' }; });
  var net = prog.reduce(function (s, x) { return s + x.m; }, 0), brut = Math.round(net * 1.2);
  var sh = U.sec(SEHIR, r), maxKat = Math.min(6, T.kat[1] + (zor && T.kat[1] > 1 ? 1 : 0));
  var tarihi = zor && maxKat > 1 && r() < .4; if (tarihi) maxKat--; var hmax = snap(maxKat * T.kh + .5, .5);
  var taks = kolay ? U.sec([.4, .45, .5], r) : U.sec([.3, .35, .4, .45, .5], r), kaks = Math.max(taks, Math.round(taks * maxKat * RR(.8, 1) * 100) / 100);
  var Aa = Math.max(brut / (kaks * .85), (brut / maxKat) / (taks * .9)) * RR(kolay ? 1.2 : 1.02, kolay ? 1.4 : 1.25);
  var q = RR(.7, 1.4), G = snap(Math.sqrt(Aa * q), .5), D = snap(Aa / G, .5);
  var KAR = { G: 'K', K: 'G', D: 'B', B: 'D' }, YAN = { G: ['D', 'B'], K: ['D', 'B'], D: ['G', 'K'], B: ['G', 'K'] };
  var yol = U.sec(['G', 'K', 'D', 'B'], r), yol2 = zor ? U.sec(YAN[yol], r) : null;
  var cek = { K: 3, G: 3, D: 3, B: 3 }; cek[yol] = 5; cek[KAR[yol]] = 3; if (yol2) cek[yol2] = 5;
  for (var t = 0; t < 40; t++) { var bw = G - cek.B - cek.D, bd = D - cek.K - cek.G; if (bw >= 7 && bd >= 7 && bw * bd >= (brut / maxKat) * (zor ? 1.45 : 1.25)) break; G = snap(G * 1.06, .5); D = snap(D * 1.06, .5); }
  var digerYon = ['G', 'K', 'D', 'B'].filter(function (y) { return y !== yol && y !== yol2; });
  var arsa = { G: G, D: D, yol: yol, yol2: yol2, manzara: U.sec(digerYon, r), egim: Math.round(kolay ? RR(0, 3) : zor ? RR(8, 20) : RR(0, 12)), cek: cek };
  /* zor: yapı yaklaşma alanının bir köşesine yakın korunan ağaç (r = taç yarıçapı) */
  if (zor) { var x0 = cek.B, x1 = G - cek.D, y0 = cek.K, y1 = D - cek.G, kx = r() < .5, ky = r() < .5, ar = snap(RR(2.5, 3.5), .5); arsa.agac = { x: snap(kx ? x0 + (x1 - x0) * .2 : x1 - (x1 - x0) * .2, .5), y: snap(ky ? y0 + (y1 - y0) * .22 : y1 - (y1 - y0) * .22, .5), r: ar }; }
  var p = {
    id: seed, tip: tipId, zorluk: zorluk, olus: Date.now(), son: Date.now(),
    ad: sh[0] + ' ' + U.sec(ADLAR, r) + ' ' + T.kisa, sehir: sh[0], iklim: sh[1],
    arsa: arsa, imar: { taks: taks, kaks: kaks, hmax: hmax, nizam: 'ayrık', tarihi: tarihi },
    prog: prog, rel: T.rel.slice(), ev: {}
  };
  return p;
};

/* ---------------- izometrik yapı: projenin evrelerine göre büyür ---------------- */
var yapi = function (p, o) {
  o = o || {}; var a = p.arsa, ev = p.ev, W = o.w || 460, H = o.h || 360, T = TIP[p.tip];
  var B = o.B || bloklar(p), kh = khOf(p), d = function (id) { return o.tum || !!ev[id]; };
  if (o.B) d = function (id) { return id === 'kutle' || id === 'arsa'; };
  var zmax = Math.max(7, B.reduce(function (m, b) { return Math.max(m, b.kat * kh); }, 0) + 3);
  var m = 6, xa = -m - (a.D + m), xb = a.G + m + m, ya = (-m - m) * .5, yb = (a.G + a.D + 2 * m) * .5;
  var s = Math.min((W - 20) / ((xb - xa) * .866), (H - 20) / (yb - ya + zmax));
  var ox = W / 2 - (xa + xb) / 2 * .866 * s, oy = H / 2 - ((ya + yb) / 2 - zmax / 2) * s;
  var P = U.isoP({ s: s, ox: ox, oy: oy }), q = U.isoPts, h = '';
  h += '<svg class="st-yapi ' + (o.cls || '') + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + X(p.ad) + ' · ' + tamam(p) + ' evre"><defs><pattern id="st-cim" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M1 5l1-2M4 5l1-2" stroke="#8FA66A" stroke-width=".7"/></pattern></defs>';
  /* yol */
  var YP = function (yn) { return { G: [[-m, a.D], [a.G + m, a.D], [a.G + m, a.D + m], [-m, a.D + m]], K: [[-m, -m], [a.G + m, -m], [a.G + m, 0], [-m, 0]], D: [[a.G, -m], [a.G + m, -m], [a.G + m, a.D + m], [a.G, a.D + m]], B: [[-m, -m], [0, -m], [0, a.D + m], [-m, a.D + m]] }[yn]; };
  [a.yol, a.yol2].filter(Boolean).forEach(function (yn) { h += '<polygon points="' + q(YP(yn).map(function (c) { return P(c[0], c[1], 0); })) + '" fill="#6B7280"/>'; });
  h += '<polygon points="' + q([P(0, 0, 0), P(a.G, 0, 0), P(a.G, a.D, 0), P(0, a.D, 0)]) + '" fill="#D9D2B4" stroke="#8A7A5A" stroke-width="1"/><polygon points="' + q([P(0, 0, 0), P(a.G, 0, 0), P(a.G, a.D, 0), P(0, a.D, 0)]) + '" fill="url(#st-cim)"/>';
  if (d('arsa')) { var y = yyDogru(p); h += '<polygon points="' + q([P(y[0], y[1], 0), P(y[2], y[1], 0), P(y[2], y[3], 0), P(y[0], y[3], 0)]) + '" fill="rgba(22,50,92,.05)" stroke="#16325C" stroke-width="1" stroke-dasharray="5 4"/>'; }
  if (d('kavram') && ev.kavram && ev.kavram.iz && !o.B) h += '<g fill="none" stroke="#C8573A" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".85">' + ev.kavram.iz.map(function (iz) { return '<polyline points="' + q(iz.map(function (c) { return P(c[0], c[1], .05); })) + '"/>'; }).join('') + '</g>';
  /* ağaçlar (manzara tarafı) */
  var agac = [], mz = a.manzara;
  for (var i = 0; i < 4; i++) { var t = (i + .5) / 4; agac.push(mz === 'K' ? [t * a.G, 1.2] : mz === 'G' ? [t * a.G, a.D - 1.2] : mz === 'D' ? [a.G - 1.2, t * a.D] : [1.2, t * a.D]); }
  var arka = agac.filter(function (c) { return c[0] + c[1] < (a.G + a.D) / 2; }), on = agac.filter(function (c) { return c[0] + c[1] >= (a.G + a.D) / 2; });
  arka.forEach(function (c) { h += U.isoAgac(P, c[0], c[1], s / 9); });
  if (a.agac) { var ag = P(a.agac.x, a.agac.y, 0); h += '<ellipse cx="' + ag[0].toFixed(1) + '" cy="' + ag[1].toFixed(1) + '" rx="' + (a.agac.r * s * .87).toFixed(1) + '" ry="' + (a.agac.r * s * .5).toFixed(1) + '" fill="rgba(46,138,90,.18)" stroke="#2E8A5A" stroke-dasharray="4 3"/>' + U.isoAgac(P, a.agac.x, a.agac.y, s / 5.5); }
  if (d('kutle') && B.length) {
    var mod = o.B ? 'hacim' : d('kesit') ? 'cephe' : d('aks') ? 'iskelet' : 'hacim';
    if (mod === 'iskelet') {
      var ax = ev.aks, L = [], bx0 = Math.min.apply(null, B.map(function (b) { return b.x; })), by0 = Math.min.apply(null, B.map(function (b) { return b.y; })), bW = Math.max.apply(null, B.map(function (b) { return b.x + b.w; })) - bx0, bD = Math.max.apply(null, B.map(function (b) { return b.y + b.d; })) - by0;
      B.forEach(function (b) {
        L.push({ x: b.x, y: b.y, z: 0, w: b.w, d: b.d, h: .25, t: 'd' });
        for (var f = 0; f < b.kat; f++) {
          L.push({ x: b.x, y: b.y, z: (f + 1) * kh - .3, w: b.w, d: b.d, h: .3, t: 'd' });
          for (var ix = 0; ix <= ax.nx; ix++) for (var iy = 0; iy <= ax.ny; iy++) { var cx = bx0 + ix * bW / ax.nx, cy = by0 + iy * bD / ax.ny; if (icinde(b, cx, cy, .01)) L.push({ x: Math.min(b.x + b.w - .4, Math.max(b.x, cx - .2)), y: Math.min(b.y + b.d - .4, Math.max(b.y, cy - .2)), z: f * kh, w: .4, d: .4, h: kh - .3, t: 'k' }); }
        }
      });
      U.isoSirala(L).forEach(function (e) { h += U.isoKutu(P, e.x, e.y, e.z, e.w, e.d, e.h, e.t === 'k' ? { ust: '#9AA6B2', sol: '#7A8794', sag: '#5E6B78', kenar: '#16325C' } : { ust: '#C9D2DC', sol: '#9AA6B2', sag: '#7A8794', kenar: '#16325C' }, { sw: .6 }); });
    } else {
      var bit = p.bitti, R = mod === 'cephe' ? (bit ? { ust: '#B9CFA0', sol: '#F1E7D2', sag: '#D8C7A6', kenar: '#16325C' } : { ust: '#ECE6D8', sol: '#E8DCC4', sag: '#CDBB98', kenar: '#16325C' }) : { ust: '#FFFFFF', sol: '#C9D6E8', sag: '#9FB3CE', kenar: '#16325C' };
      U.isoSirala(B.map(function (b) { return { x: b.x, y: b.y, z: 0, w: b.w, d: b.d, h: b.kat * kh }; })).forEach(function (b) {
        h += U.isoKutu(P, b.x, b.y, 0, b.w, b.d, b.h, R, { opak: mod === 'hacim' ? .72 : null, pencere: mod === 'cephe' ? kh : (d('plan') ? kh : 0), camRenk: mod === 'cephe' ? (bit ? '#F2C26B' : '#8DB8D8') : 'none', sw: 1 });
      });
    }
  }
  on.forEach(function (c) { h += U.isoAgac(P, c[0], c[1], s / 9); });
  if (!p.bitti && !o.B && !o.tum) { var v = P(a.G + 2, -2, 0), vt = P(a.G + 2, -2, zmax - 1); h += '<g class="st-vinc"><path d="M' + v[0].toFixed(1) + ' ' + v[1].toFixed(1) + 'V' + vt[1].toFixed(1) + 'h-' + (s * 9).toFixed(1) + '" stroke="#D9A23A" stroke-width="3" fill="none"/><path d="M' + (vt[0] - s * 7).toFixed(1) + ' ' + vt[1].toFixed(1) + 'v' + (s * 3).toFixed(1) + '" stroke="#333" stroke-width="1"/></g>'; }
  if (d('imar') && !o.B) h += '<g transform="translate(' + (W - 70) + ' 18)"><rect width="58" height="22" rx="11" fill="#2E8A5A"/><text x="29" y="15" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">imar ✓</text></g>';
  if (p.bitti && !o.B) h += '<g transform="translate(' + (W - 64) + ' ' + (H - 60) + ')"><g class="st-muhur"><circle r="38" fill="rgba(255,255,255,.7)" stroke="#C8573A" stroke-width="4"/><circle r="30" fill="none" stroke="#C8573A" stroke-width="1.2"/><text y="-2" text-anchor="middle" font-size="10" font-weight="800" fill="#C8573A">' + (ort(p) >= 60 ? 'ONAYLANDI' : 'REVİZYON') + '</text><text y="12" text-anchor="middle" font-size="9" fill="#C8573A">%' + ort(p) + '</text></g></g>';
  /* kuzey oku */
  h += '<g transform="translate(26 30)"><circle r="14" fill="rgba(255,255,255,.8)" stroke="#16325C"/><path d="M0 -10L5 6 0 2-5 6Z" fill="#16325C" transform="rotate(-30)"/><text x="0" y="28" text-anchor="middle" font-size="9" font-weight="700" fill="#16325C">K</text></g>';
  return h + '</svg>';
};
A.studyoYapi = yapi;

/* ---------------- 2B arsa görünümü (evre tuvalleri) ---------------- */
var gor = function (G, D, VW, VH, pad) {
  VW = VW || 720; VH = VH || 480; pad = pad == null ? 60 : pad;
  var s = Math.min((VW - 2 * pad) / G, (VH - 2 * pad) / D), ox = (VW - G * s) / 2, oy = (VH - D * s) / 2;
  return { s: s, ox: ox, oy: oy, x: function (v) { return ox + v * s; }, y: function (v) { return oy + v * s; }, mx: function (px) { return (px - ox) / s; }, my: function (py) { return (py - oy) / s; } };
};
var zemin = function (p, V) {
  var a = p.arsa, h = '<defs><pattern id="st-izg" width="' + V.s + '" height="' + V.s + '" patternUnits="userSpaceOnUse" x="' + V.ox + '" y="' + V.oy + '"><path d="M' + V.s + ' 0H0V' + V.s + '" fill="none" stroke="#E4DCC8" stroke-width=".6"/></pattern></defs>';
  h += '<rect x="0" y="0" width="720" height="480" fill="#FBF8F0"/>';
  var yolCiz = function (yn) { var yl = { G: [V.x(0) - 40, V.y(a.D) + 6, a.G * V.s + 80, 34], K: [V.x(0) - 40, V.y(0) - 40, a.G * V.s + 80, 34], D: [V.x(a.G) + 6, V.y(0) - 40, 34, a.D * V.s + 80], B: [V.x(0) - 40, V.y(0) - 40, 34, a.D * V.s + 80] }[yn];
  return '<rect x="' + yl[0] + '" y="' + yl[1] + '" width="' + yl[2] + '" height="' + yl[3] + '" fill="#8C939E"/><text x="' + (yl[0] + yl[2] / 2) + '" y="' + (yl[1] + yl[3] / 2 + 4) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#fff" letter-spacing=".1em"' + (yn === 'D' || yn === 'B' ? ' transform="rotate(-90 ' + (yl[0] + yl[2] / 2) + ' ' + (yl[1] + yl[3] / 2) + ')"' : '') + '>YOL · GÜRÜLTÜ</text>'; };
  h += [a.yol, a.yol2].filter(Boolean).map(yolCiz).join('');
  h += '<rect x="' + V.x(0) + '" y="' + V.y(0) + '" width="' + a.G * V.s + '" height="' + a.D * V.s + '" fill="url(#st-izg)" stroke="#16325C" stroke-width="2.4"/>';
  var mz = a.manzara, mp = { K: [V.x(a.G / 2), V.y(0) - 22, 0], G: [V.x(a.G / 2), V.y(a.D) + 26, 180], D: [V.x(a.G) + 24, V.y(a.D / 2), 90], B: [V.x(0) - 24, V.y(a.D / 2), 270] }[mz];
  h += '<g transform="translate(' + mp[0] + ' ' + mp[1] + ')"><path d="M-14 6Q0 -12 14 6" fill="none" stroke="#2E8A5A" stroke-width="2.4" transform="rotate(' + mp[2] + ')"/><text y="' + (mz === 'K' ? -10 : 20) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#2E8A5A">manzara</text></g>';
  h += '<g transform="translate(680 44)"><circle r="18" fill="#fff" stroke="#16325C"/><path d="M0 -13L6 8 0 3-6 8Z" fill="#16325C"/><text y="34" text-anchor="middle" font-size="11" font-weight="800" fill="#16325C">K</text></g>';
  h += '<g transform="translate(680 440)"><circle r="12" fill="#F2C26B"/><text y="-18" text-anchor="middle" font-size="10" fill="#8A6A1A">güney ↓</text></g>';
  if (a.agac) h += '<g><circle cx="' + V.x(a.agac.x) + '" cy="' + V.y(a.agac.y) + '" r="' + a.agac.r * V.s + '" fill="rgba(46,138,90,.22)" stroke="#2E8A5A" stroke-width="2" stroke-dasharray="6 4"/><circle cx="' + V.x(a.agac.x) + '" cy="' + V.y(a.agac.y) + '" r="5" fill="#6B4A2E"/><text x="' + V.x(a.agac.x) + '" y="' + (V.y(a.agac.y) - a.agac.r * V.s - 6) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="#2E8A5A">korunan çınar · Ø' + U.tr(a.agac.r * 2, 1) + ' m taç</text></g>';
  if (p.imar.tarihi) h += '<text x="16" y="22" font-size="11" font-weight="700" fill="#8A6A3E">tarihi doku: saçak hattı komşularla uyumlu, Hmax düşük</text>';
  h += '<text x="16" y="470" font-size="11" fill="#5D6675" font-family="JetBrains Mono,monospace">' + ZOR[zr(p)].ad.toLocaleLowerCase('tr') + ' · arsa ' + tr(a.G, 1) + ' × ' + tr(a.D, 1) + ' m · eğim %' + a.egim + '</text>';
  return h;
};
var kunyeImar = function (p) { var c = p.arsa.cek, I = p.imar; return '<div class="st-q"><p>İmar durumu</p><dl class="st-kunye" style="padding:0;border:0;background:none;margin:0"><dl style="display:grid;grid-template-columns:auto 1fr;gap:3px 12px;margin:0;font-size:13.5px"><dt>Nizam</dt><dd style="margin:0;font-weight:600">' + I.nizam + '</dd><dt>Ön bahçe (yol)</dt><dd style="margin:0;font-weight:600">' + c[p.arsa.yol] + ' m · ' + YON[p.arsa.yol] + '</dd><dt>Yan bahçe</dt><dd style="margin:0;font-weight:600">3 m</dd><dt>Arka bahçe</dt><dd style="margin:0;font-weight:600">3 m</dd><dt>TAKS / KAKS</dt><dd style="margin:0;font-weight:600">' + tr(I.taks) + ' / ' + tr(I.kaks) + '</dd><dt>Hmax</dt><dd style="margin:0;font-weight:600">' + tr(I.hmax, 1) + ' m</dd></dl></dl></div>'; };

/* soru kutusu: [soru, şıklar, doğru, açıklama] */
var soruKutu = function (q, i) { return '<div class="st-q" data-sq="' + i + '"><p>' + X(q[0]) + '</p>' + q[1].map(function (o, j) { return '<button type="button" data-so="' + j + '" aria-pressed="false">' + X(o) + '</button>'; }).join('') + '<p class="at-not" data-sa hidden></p></div>'; };
var soruBagla = function (g, S, cev) { $$('[data-sq]', g).forEach(function (el) { var i = +el.getAttribute('data-sq'); $$('[data-so]', el).forEach(function (b) { b.onclick = function () { if (el.classList.contains('kilit')) return; $$('[data-so]', el).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', 'true'); cev[i] = +b.getAttribute('data-so'); }; }); }); };
var soruGoster = function (g, S, cev) { var d = 0; $$('[data-sq]', g).forEach(function (el) { var i = +el.getAttribute('data-sq'), q = S[i]; el.classList.add('kilit'); $$('[data-so]', el).forEach(function (b, j) { if (j === q[2]) b.classList.add('iyi'); else if (j === cev[i]) b.classList.add('zay'); }); var a = $('[data-sa]', el); a.hidden = false; a.textContent = q[3]; if (cev[i] === q[2]) d++; }); return d; };
var karSik = function (q) { var s = q[1].map(function (o, i) { return i; }); s = A.karistir(s); return [q[0], s.map(function (i) { return q[1][i]; }), s.indexOf(q[2]), q[3]]; };

/* evre başlığı, sonuç kutusu */
var basl = function (p, i) { var e = EV[i]; return '<header class="st-eb"><button type="button" class="at-btn ince" data-pano>← Proje panosu</button><div><span class="k">evre ' + (i + 1) + ' / ' + EV.length + ' · ' + X(p.ad) + '</span><h2>' + X(e.ad) + '</h2><p>' + X(e.ne) + '</p></div><details><summary>Neden önemli?</summary><p>' + X(e.neden) + '</p></details></header>'; };
var evKaydet = function (p, id, veri, puan) { veri.p = Math.max(0, Math.min(100, Math.round(puan))); p.ev[id] = veri; p.son = Date.now(); kaydet(); return veri.p; };
var sonuc = function (g, p, i, puan, notlar) {
  var k = $('.st-sonuc', g); k.hidden = false;
  k.innerHTML = '<div class="s3-kap" data-s3>' + yapi(p, { w: 640, h: 300 }) + '</div><div class="st-son-in">' + U.halka(puan / 100, 84, puan >= 70 ? '#2E8A5A' : puan >= 50 ? '#D9A23A' : '#C8573A') + '<div style="flex:1"><span class="k">evre kaydedildi</span><b style="display:block;font:800 22px var(--bas);color:var(--lac)">' + X(EV[i].ad) + ': %' + puan + '</b><ul>' + notlar.map(function (n) { return '<li class="' + (n[0] ? '' : 'no') + '">' + X(n[1]) + '</li>'; }).join('') + '</ul><div class="at-row">' + (i < EV.length - 1 ? '<button type="button" class="at-btn pri" data-sonraki>Sonraki evre: ' + X(EV[i + 1].ad) + ' →</button>' : '') + '<button type="button" class="at-btn" data-pano>Proje panosu</button><button type="button" class="at-btn ince" data-tekrar>Bu evreyi yeniden yap</button></div></div></div>';
  var sn = $('[data-sonraki]', k); if (sn) sn.onclick = function () { evreAc(p, i + 1); };
  $('[data-tekrar]', k).onclick = function () { evreAc(p, i); };
  $$('[data-pano]', k).forEach(function (b) { b.onclick = function () { pano(p); }; });
  if (puan >= 70) A.damga('%' + puan);
  maket($('[data-s3]', k), p, { oynat: EV[i].id, u: 3.3 });
  try { k.scrollIntoView({ behavior: A.RM ? 'auto' : 'smooth', block: 'center' }); } catch (e) { }
};

/* ================= EVRE 1 · ARSA ANALİZİ ================= */
var EVF = {};
EVF.arsa = function (g, p, i) {
  var a = p.arsa, V = gor(a.G, a.D), dg = yyDogru(p), r = [1, 1, a.G - 1, a.D - 1], cev = {};
  var ik = IKLIM[p.iklim], S = [
    karSik(['Arsan ' + p.sehir + '’da, ' + ik.ad + ' iklim bölgesinde. Kütle ve cephe stratejin ne olmalı?', Object.keys(IKLIM).map(function (k) { return IKLIM[k].st; }), Object.keys(IKLIM).indexOf(p.iklim), 'Doğru strateji: ' + ik.st]),
    karSik(['Yol (' + YON[a.yol] + ') tarafı gürültülü. Bu cepheye hangi mekânları koymak en doğrusu?', ['Depo, ıslak hacim, merdiven gibi servis mekânlarını; tampon olsunlar', 'Yatak odaları ve okuma alanları gibi sakin mekânları', 'En büyük cam yüzeyli yaşama alanını', 'Hiçbirini; o cepheyi tamamen sağır bırakırım', 'Fark etmez, gürültü tasarımı etkilemez'], 0, 'Servis mekânları gürültüye tampon olur; sakin mekânlar manzara (' + YON[a.manzara] + ') ve bahçe tarafına bakar.'])
  ];
  g.innerHTML = basl(p, i) + '<div class="st-iki"><div><svg class="ax-tuval st-svg" viewBox="0 0 720 480">' + zemin(p, V) + '<g class="st-yy"></g><g class="st-dg"></g></svg><p class="at-not">Kesikli çerçevenin kenarlarını sürükle. Kenar yanındaki sayı, arsa sınırına uzaklıktır (0,5 m adımla).</p></div><div class="st-yanp">' + kunyeImar(p) + S.map(soruKutu).join('') + '<button type="button" class="at-btn pri" data-kontrol>Kontrol et ve kaydet</button></div></div><div class="st-sonuc" hidden></div>';
  var svg = $('svg', g), Gy = $('.st-yy', svg);
  var ciz = function () {
    var x0 = V.x(r[0]), y0 = V.y(r[1]), x1 = V.x(r[2]), y1 = V.y(r[3]);
    var et = function (x, y, t, rot) { return '<g transform="translate(' + x + ' ' + y + ')' + (rot ? ' rotate(-90)' : '') + '"><rect x="-22" y="-10" width="44" height="18" rx="9" fill="#16325C"/><text y="3" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">' + t + '</text></g>'; };
    Gy.innerHTML = '<rect x="' + x0 + '" y="' + y0 + '" width="' + (x1 - x0) + '" height="' + (y1 - y0) + '" fill="rgba(217,162,58,.16)" stroke="#C8573A" stroke-width="2" stroke-dasharray="8 5"/>' +
      [['B', x0, y0, x0, y1], ['D', x1, y0, x1, y1], ['K', x0, y0, x1, y0], ['G', x0, y1, x1, y1]].map(function (e) { return '<line data-h="' + e[0] + '" x1="' + e[1] + '" y1="' + e[2] + '" x2="' + e[3] + '" y2="' + e[4] + '" stroke="transparent" stroke-width="22" style="cursor:' + (e[0] === 'B' || e[0] === 'D' ? 'ew-resize' : 'ns-resize') + '"/>'; }).join('') +
      '<g fill="#C8573A">' + [[x0, (y0 + y1) / 2], [x1, (y0 + y1) / 2], [(x0 + x1) / 2, y0], [(x0 + x1) / 2, y1]].map(function (c) { return '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="7" stroke="#fff" stroke-width="2" pointer-events="none"/>'; }).join('') + '</g>' +
      et((V.x(0) + x0) / 2, (y0 + y1) / 2 - 24, tr(r[0], 1)) + et((V.x(a.G) + x1) / 2, (y0 + y1) / 2 - 24, tr(a.G - r[2], 1)) + et((x0 + x1) / 2 + 40, (V.y(0) + y0) / 2, tr(r[1], 1)) + et((x0 + x1) / 2 + 40, (V.y(a.D) + y1) / 2, tr(a.D - r[3], 1));
  };
  ciz();
  var akt = null, kilit = false;
  svg.addEventListener('pointerdown', function (e) { var h = e.target.closest('[data-h]'); if (!h || kilit) return; akt = h.getAttribute('data-h'); svg.setPointerCapture(e.pointerId); });
  svg.addEventListener('pointermove', function (e) { if (!akt) return; var c = U.nokta(svg, e), mx = snap(V.mx(c[0])), my = snap(V.my(c[1]));
    if (akt === 'B') r[0] = Math.max(0, Math.min(r[2] - 3, mx)); if (akt === 'D') r[2] = Math.min(a.G, Math.max(r[0] + 3, mx));
    if (akt === 'K') r[1] = Math.max(0, Math.min(r[3] - 3, my)); if (akt === 'G') r[3] = Math.min(a.D, Math.max(r[1] + 3, my)); ciz(); });
  svg.addEventListener('pointerup', function () { akt = null; });
  soruBagla(g, S, cev);
  $('[data-kontrol]', g).onclick = function () {
    if (cev[0] == null || cev[1] == null) { A.toast('Önce iki soruyu da cevapla.'); return; }
    this.disabled = true; kilit = true;
    var hata = [Math.abs(r[0] - dg[0]), Math.abs(r[1] - dg[1]), Math.abs(r[2] - dg[2]), Math.abs(r[3] - dg[3])];
    var yp = hata.reduce(function (s, h) { return s + Math.max(0, 1 - h / (2 * tl(p))); }, 0) / 4, d = soruGoster(g, S, cev);
    $('.st-dg', svg).innerHTML = '<rect x="' + V.x(dg[0]) + '" y="' + V.y(dg[1]) + '" width="' + (dg[2] - dg[0]) * V.s + '" height="' + (dg[3] - dg[1]) * V.s + '" fill="none" stroke="#2E8A5A" stroke-width="3"/><text x="' + V.x(dg[0]) + '" y="' + (V.y(dg[1]) - 6) + '" font-size="12" font-weight="700" fill="#2E8A5A">doğru yapı yaklaşma sınırı</text>';
    var puan = yp * 60 + d * 20;
    evKaydet(p, 'arsa', { r: r }, puan);
    sonuc(g, p, i, Math.round(puan), [[yp > .9, 'Çekme mesafeleri: ' + (yp > .9 ? 'doğru uygulandı' : 'ön bahçe yol (' + YON[a.yol] + ') tarafında ' + a.cek[a.yol] + ' m, diğerleri 3 m olmalıydı') + '.'], [cev[0] === S[0][2], 'İklim stratejisi'], [cev[1] === S[1][2], 'Gürültüye karşı zonlama'], [true, 'Yapılaşabilir alan: ' + tr((dg[2] - dg[0]) * (dg[3] - dg[1]), 0) + ' m², TAKS ile izin verilen taban: ' + tr(a.G * a.D * p.imar.taks, 0) + ' m².']]);
  };
};

/* ================= EVRE 2 · KAVRAM ESKİZİ ================= */
EVF.kavram = function (g, p, i) {
  var a = p.arsa, V = gor(a.G, a.D), dg = yyDogru(p), kay = p.ev.kavram || {}, iz = (kay.iz || []).map(function (s) { return s.slice(); }), kv = kay.k || null, kalem = 2.4;
  g.innerHTML = basl(p, i) + '<div class="st-iki"><div><svg class="ax-tuval st-svg" viewBox="0 0 720 480">' + zemin(p, V) + '<rect x="' + V.x(dg[0]) + '" y="' + V.y(dg[1]) + '" width="' + (dg[2] - dg[0]) * V.s + '" height="' + (dg[3] - dg[1]) * V.s + '" fill="none" stroke="#C8573A" stroke-dasharray="6 5" opacity=".6"/><g class="st-iz" fill="none" stroke="#1B2433" stroke-linecap="round" stroke-linejoin="round"></g><path class="st-akt" fill="none" stroke="#1B2433" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
    '<div class="at-row"><button type="button" class="at-btn ince" data-kl="1.4">İnce kalem</button><button type="button" class="at-btn ince" data-kl="2.4">Orta kalem</button><button type="button" class="at-btn ince" data-kl="4.5">Kalın keçeli</button><button type="button" class="at-btn ince" data-geri>↶ Son çizgiyi geri al</button><button type="button" class="at-btn ince" data-sil>Temizle</button></div></div>' +
    '<div class="st-yanp"><div class="st-q"><p>Kavramını seç</p><div class="st-kav">' + KAV.map(function (k) { return '<button type="button" data-kv="' + k[0] + '" aria-pressed="' + (kv === k[0]) + '"><b>' + X(k[1]) + '</b>' + X(k[2]) + '</button>'; }).join('') + '</div></div>' +
    '<div class="st-q"><p>Kavram cümlen</p><textarea class="st-ta" maxlength="400" placeholder="Örn. Yapı, yoldan geri çekilen bir eşik bahçesiyle başlar; mekânlar manzaraya doğru açılarak çoğalır.">' + X(kay.c || '') + '</textarea><p class="at-not">Fikrini mekân, kullanıcı ve arsa üzerinden anlat (en az 60 karakter).</p></div>' +
    '<div class="st-hik">Hoca notu: Eskiz güzel olmak zorunda değil, net olmak zorunda. Giriş nereden, yapı neye açılıyor, güneş nereden geliyor: bunları okuyabileyim.</div><button type="button" class="at-btn pri" data-kontrol>Eskizi kaydet</button></div></div><div class="st-sonuc" hidden></div>';
  var svg = $('svg', g), Gi = $('.st-iz', svg), akt = $('.st-akt', svg), cur = null;
  var d = function (L) { return L.map(function (c, j) { return (j ? 'L' : 'M') + V.x(c[0]).toFixed(1) + ' ' + V.y(c[1]).toFixed(1); }).join(''); };
  var ciz = function () { Gi.innerHTML = iz.map(function (s) { return '<path d="' + d(s) + '" stroke-width="' + (s.w || 2.4) + '"/>'; }).join(''); };
  ciz();
  svg.addEventListener('pointerdown', function (e) { var c = U.nokta(svg, e); cur = [[U.yuv(V.mx(c[0]), 1), U.yuv(V.my(c[1]), 1)]]; cur.w = kalem; svg.setPointerCapture(e.pointerId); });
  svg.addEventListener('pointermove', function (e) { if (!cur) return; var c = U.nokta(svg, e), m = [U.yuv(V.mx(c[0]), 1), U.yuv(V.my(c[1]), 1)], l = cur[cur.length - 1]; if (Math.hypot(m[0] - l[0], m[1] - l[1]) >= .3) cur.push(m); akt.setAttribute('d', d(cur)); akt.setAttribute('stroke-width', kalem); });
  svg.addEventListener('pointerup', function () { if (cur && cur.length > 1 && iz.length < 80) { iz.push(cur); ciz(); } cur = null; akt.setAttribute('d', ''); });
  $$('[data-kl]', g).forEach(function (b) { b.onclick = function () { kalem = +b.getAttribute('data-kl'); }; });
  $('[data-geri]', g).onclick = function () { iz.pop(); ciz(); };
  $('[data-sil]', g).onclick = function () { iz = []; ciz(); };
  $$('[data-kv]', g).forEach(function (b) { b.onclick = function () { kv = b.getAttribute('data-kv'); $$('[data-kv]', g).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); }; });
  $('[data-kontrol]', g).onclick = function () {
    var c = $('.st-ta', g).value.trim(), uz = iz.reduce(function (s, L) { for (var j = 1; j < L.length; j++) s += Math.hypot(L[j][0] - L[j - 1][0], L[j][1] - L[j - 1][1]); return s; }, 0);
    if (!iz.length) { A.toast('Önce arsanın üstüne bir eskiz çiz.'); return; }
    var hedef = (a.G + a.D) * 2.5, e1 = Math.min(1, uz / hedef), e2 = kv ? 1 : 0, e3 = Math.min(1, c.length / 60);
    var kayIz = iz.map(function (L) { var o = L.map(function (q) { return [q[0], q[1]]; }); o.w = L.w; return o; });
    var puan = e1 * 40 + e2 * 20 + e3 * 40;
    evKaydet(p, 'kavram', { iz: kayIz.slice(0, 80), k: kv, c: c.slice(0, 400) }, puan);
    sonuc(g, p, i, Math.round(puan), [[e1 >= 1, 'Eskiz yoğunluğu: ' + Math.round(uz) + ' m çizgi' + (e1 < 1 ? ' (daha cesur ol; alternatif kütleleri de dene)' : '')], [e2 > 0, 'Kavram: ' + (kv ? KAV.filter(function (k) { return k[0] === kv; })[0][1] : 'seçilmedi')], [e3 >= 1, 'Kavram cümlesi ' + c.length + ' karakter' + (e3 < 1 ? ' (fikri mekân ve kullanıcıyla anlat)' : '')]]);
  };
};

/* ================= EVRE 3 · KÜTLE ================= */
EVF.kutle = function (g, p, i) {
  var a = p.arsa, I = p.imar, T = TIP[p.tip], V = gor(a.G, a.D), dg = yyDogru(p), Aa = a.G * a.D, br = brutAlan(p);
  var B = bloklar(p).map(function (b) { return { x: b.x, y: b.y, w: b.w, d: b.d, kat: b.kat }; });
  var RENK = ['#2E5E78', '#C8573A', '#4E7A4A', '#7A4A7A'];
  g.innerHTML = basl(p, i) + '<div class="st-iki"><div><div class="s3-duz" hidden><div class="s3-sek"><button type="button" data-ar="cek" aria-pressed="true">↕ Çek-it</button><button type="button" data-ar="tasi" aria-pressed="false">✥ Taşı</button><button type="button" data-ar="ekle" aria-pressed="false">+ Blok çiz</button><button type="button" data-geri disabled>↶ Geri al</button><button type="button" data-ust>Üstten bak</button><i></i><button type="button" data-g2>2B plana geç</button></div><div class="s3-kap" data-s3></div><p class="at-not" data-a3></p></div><div class="s3-iki"><div class="s3-sek" data-s2 hidden><i></i><button type="button" data-g3>3B makete geç</button></div><svg class="ax-tuval st-svg" viewBox="0 0 720 480">' + zemin(p, V) + '<rect x="' + V.x(dg[0]) + '" y="' + V.y(dg[1]) + '" width="' + (dg[2] - dg[0]) * V.s + '" height="' + (dg[3] - dg[1]) * V.s + '" fill="rgba(217,162,58,.1)" stroke="#C8573A" stroke-dasharray="8 5" stroke-width="1.6"/><g class="st-bk"></g></svg><p class="at-not">Boş alanda sürükleyerek blok çiz (en çok 4). Bloğu tutup taşı, sağ alt köşeden boyutlandır. 0,5 m ızgaraya oturur.</p></div><div class="ax-olc st-o"></div></div>' +
    '<div class="st-yanp"><div class="st-q"><p>Bloklar</p><div class="st-bl"></div></div><div class="st-q" data-isok style="padding:6px"><div class="st-iso"></div></div><div class="st-q"><p>Program</p><p class="at-not" style="margin:0">Net ' + netAlan(p) + ' m² + %20 dolaşım = <b>brüt ' + br + ' m²</b>. Kat yüksekliği ' + tr(T.kh, 1) + ' m kabul edilir.</p></div><button type="button" class="at-btn pri" data-kontrol>Kütleyi kaydet</button></div></div><div class="st-sonuc" hidden></div>';
  var svg = $('.st-svg', g), Gk = $('.st-bk', svg), d3 = null, gec = [], uc = false;
  var kop = function () { return B.map(function (b) { return { x: b.x, y: b.y, w: b.w, d: b.d, kat: b.kat }; }); };
  var gecYaz = function (e) { gec.push(e); if (gec.length > 40) gec.shift(); $('[data-geri]', g).disabled = false; };
  var olc = function () {
    var PA = zr(p) === 'zor' ? .95 : zr(p) === 'kolay' ? .8 : .9, PB = zr(p) === 'zor' ? 1.25 : zr(p) === 'kolay' ? 1.6 : 1.35, tb = taban(B), ins = insaat(B), ks = katSay(B), hh = ks * T.kh, ic = B.every(function (b) { return b.x >= dg[0] - .01 && b.y >= dg[1] - .01 && b.x + b.w <= dg[2] + .01 && b.y + b.d <= dg[3] + .01; });
    return [['Taban alanı', tr(tb, 0) + ' / ' + tr(Aa * I.taks, 0) + ' m²', B.length && tb <= Aa * I.taks + .01, 'TAKS ' + tr(I.taks)], ['İnşaat alanı', tr(ins, 0) + ' / ' + tr(Aa * I.kaks, 0) + ' m²', B.length && ins <= Aa * I.kaks + .01, 'KAKS ' + tr(I.kaks)], ['Program', tr(ins, 0) + ' / ' + br + ' m²', ins >= br * PA && ins <= br * PB, '%' + Math.round(PA * 100) + '–' + Math.round(PB * 100) + ' arası'], ['Yükseklik', tr(hh, 1) + ' / ' + tr(I.hmax, 1) + ' m', B.length && hh <= I.hmax, ks + ' kat'], ['Sınır içinde', ic ? 'evet' : 'hayır', B.length && ic, 'yapı yaklaşma']].concat(a.agac ? [['Korunan ağaç', agacCak(B, a) ? 'taca giriyor' : 'korunuyor', B.length && !agacCak(B, a), 'taç alanı boş']] : []);
  };
  var ciz = function () {
    Gk.innerHTML = B.map(function (b, j) { var x = V.x(b.x), y = V.y(b.y), w = b.w * V.s, h = b.d * V.s; return '<g><rect class="st-blok" data-b="' + j + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + RENK[j] + '" fill-opacity=".28" stroke="' + RENK[j] + '" stroke-width="2.4"/><text x="' + (x + w / 2) + '" y="' + (y + h / 2 - 2) + '" text-anchor="middle" font-size="13" font-weight="800" fill="' + RENK[j] + '" pointer-events="none">' + 'ABCD'[j] + ' · ' + b.kat + ' kat</text><text x="' + (x + w / 2) + '" y="' + (y + h / 2 + 14) + '" text-anchor="middle" font-size="11" fill="#1B2433" pointer-events="none">' + tr(b.w, 1) + ' × ' + tr(b.d, 1) + ' m</text><rect class="st-tut" data-r="' + j + '" x="' + (x + w - 9) + '" y="' + (y + h - 9) + '" width="16" height="16" rx="3" fill="#fff" stroke="' + RENK[j] + '" stroke-width="2.4"/></g>'; }).join('');
    $('.st-bl', g).innerHTML = B.length ? B.map(function (b, j) { return '<div><span><b style="color:' + RENK[j] + '">Blok ' + 'ABCD'[j] + '</b> ' + tr(b.w, 1) + ' × ' + tr(b.d, 1) + ' m</span><button type="button" data-kat="' + j + ':-1" aria-label="Kat azalt">−</button><b>' + b.kat + ' kat</b><button type="button" data-kat="' + j + ':1" aria-label="Kat artır">+</button><button type="button" data-bs="' + j + '" aria-label="Bloğu sil">✕</button></div>'; }).join('') : '<p class="at-not" style="margin:0">Henüz blok yok. Arsada sürükleyerek çiz.</p>';
    $('.st-o', g).innerHTML = olc().map(function (o) { return '<div class="' + (o[2] ? 'ok' : 'no') + '"><small>' + X(o[0]) + ' · ' + X(o[3]) + '</small><b>' + X(o[1]) + '</b></div>'; }).join('');
    if (!uc) $('.st-iso', g).innerHTML = yapi(p, { B: B, w: 320, h: 240 });
    if (d3) { d3.ciz(); hud(); }
    $$('[data-kat]', g).forEach(function (bt) { bt.onclick = function () { var v = bt.getAttribute('data-kat').split(':'), b = B[+v[0]]; gecYaz(kop()); b.kat = Math.max(1, Math.min(6, b.kat + (+v[1]))); ciz(); }; });
    $$('[data-bs]', g).forEach(function (bt) { bt.onclick = function () { gecYaz(kop()); B.splice(+bt.getAttribute('data-bs'), 1); ciz(); }; });
  };
  /* 3B kütle kurma: aynı B üstünde çalışır; 2B plan yanında durur */
  var hud = function () { var k = $('.s3-hud', g); if (!k) return; var O = olc(), oran = [taban(B) / (Aa * I.taks), insaat(B) / (Aa * I.kaks), insaat(B) / br, katSay(B) * T.kh / I.hmax]; k.innerHTML = [0, 1, 2, 3].map(function (j) { return '<div class="' + (O[j][2] ? '' : 'no') + '"><span>' + ['Taban (TAKS)', 'İnşaat (KAKS)', 'Program', 'Yükseklik'][j] + '<b>' + X(O[j][1]) + '</b></span><i style="--p:' + Math.min(100, Math.round(oran[j] * 100)) + '%"></i></div>'; }).join(''); };
  var AN = { cek: 'Bir yüzeyi tutup çek: yan yüz bloğu uzatır, üst yüz kat ekler. Boşluktan sürükleyince maket döner. Saydam kutu imar sınırıdır; aşan yer kızarır.', tasi: 'Bloğu tutup arsada kaydır.', ekle: 'Arsanın üstünde sürükleyerek yeni blok çiz (en çok 4).' };
  var arac = function (v) { if (d3) d3.arac(v); $$('[data-ar]', g).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-ar') === v); }); $('[data-a3]', g).textContent = AN[v]; };
  var gecis = function (v) { uc = v; $('.s3-duz', g).hidden = !v; $('.s3-iki', g).hidden = v; $('[data-isok]', g).hidden = v; $('[data-s2]', g).hidden = false; if (!v) { if (d3) { d3.kapat(); d3 = null; } ciz(); return; } var kap = $('[data-s3]', g); kap.classList.add('var'); kap.innerHTML = '<div class="s3-hud"></div>'; d3 = U3.duzenle(kap, { p: p, B: function () { return B; }, yaz: function (y) { B = y; }, kh: T.kh, sinir: dg, hmax: I.hmax, enCok: 4, katlar: Math.min(T.kat[1], 2), toast: A.toast, gecmis: function (e) { gecYaz(e); ciz(); }, aracBitti: arac, degis: hud, hata: function () { gecis(false); $('[data-s2]', g).hidden = true; } }); arac(B.length ? 'cek' : 'ekle'); ciz(); };
  $$('[data-ar]', g).forEach(function (b) { b.onclick = function () { arac(b.getAttribute('data-ar')); }; });
  $('[data-geri]', g).onclick = function () { if (!gec.length) return; B = gec.pop(); this.disabled = !gec.length; ciz(); };
  $('[data-ust]', g).onclick = function () { if (d3) d3.ust(); }; $('[data-g2]', g).onclick = function () { gecis(false); }; $('[data-g3]', g).onclick = function () { gecis(true); };
  ciz();
  u3().then(function (m) { if (!m || !svg.isConnected) return; try { gecis(true); g._s3 = d3; } catch (e) { if (window.console) console.warn('[stüdyo 3B]', e); d3 = null; gecis(false); $('[data-s2]', g).hidden = true; } });
  var mod = null;
  svg.addEventListener('pointerdown', function (e) {
    var c = U.nokta(svg, e), mx = snap(V.mx(c[0])), my = snap(V.my(c[1])), t = e.target;
    if (t.hasAttribute('data-r')) mod = { t: 'r', j: +t.getAttribute('data-r') };
    else if (t.hasAttribute('data-b')) { var j = +t.getAttribute('data-b'); mod = { t: 'm', j: j, dx: mx - B[j].x, dy: my - B[j].y }; }
    else { if (B.length >= 4) { A.toast('En çok 4 blok.'); return; } if (mx < 0 || my < 0 || mx > a.G || my > a.D) return; B.push({ x: mx, y: my, w: .5, d: .5, kat: Math.min(T.kat[1], 2) }); mod = { t: 'y', j: B.length - 1, x0: mx, y0: my }; }
    svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove', function (e) {
    if (!mod) return; var c = U.nokta(svg, e), mx = Math.max(0, Math.min(a.G, snap(V.mx(c[0])))), my = Math.max(0, Math.min(a.D, snap(V.my(c[1])))), b = B[mod.j];
    if (mod.t === 'm') { b.x = Math.max(0, Math.min(a.G - b.w, mx - mod.dx)); b.y = Math.max(0, Math.min(a.D - b.d, my - mod.dy)); }
    if (mod.t === 'r') { b.w = Math.max(3, mx - b.x); b.d = Math.max(3, my - b.y); }
    if (mod.t === 'y') { b.x = Math.min(mod.x0, mx); b.y = Math.min(mod.y0, my); b.w = Math.max(.5, Math.abs(mx - mod.x0)); b.d = Math.max(.5, Math.abs(my - mod.y0)); }
    ciz();
  });
  svg.addEventListener('pointerup', function () { if (mod && mod.t === 'y') { var b = B[mod.j]; if (b.w < 3 || b.d < 3) { B.splice(mod.j, 1); A.toast('Blok en az 3 × 3 m olmalı.'); } } mod = null; ciz(); });
  $('[data-kontrol]', g).onclick = function () {
    if (!B.length) { A.toast('Önce en az bir blok çiz.'); return; }
    var O = olc(), puan = O.filter(function (o) { return o[2]; }).length / O.length * 100;
    if (p.ev.kutle) { delete p.ev.plan; delete p.ev.aks; delete p.ev.imar; }   /* kütle değişti: geometriye bağlı evreler yeniden yapılmalı */
    if (d3) { d3.kapat(); d3 = null; uc = false; $('.s3-duz', g).hidden = true; $('.s3-iki', g).hidden = false; $('[data-s2]', g).hidden = true; ciz(); }
    evKaydet(p, 'kutle', { B: B.map(function (b) { return { x: b.x, y: b.y, w: b.w, d: b.d, kat: b.kat }; }) }, puan);
    sonuc(g, p, i, Math.round(puan), O.map(function (o) { return [o[2], o[0] + ': ' + o[1] + ' (' + o[3] + ')']; }));
  };
};

/* ================= EVRE 4 · İLİŞKİ ŞEMASI ================= */
EVF.ilis = function (g, p, i) {
  var a = p.arsa, Pr = p.prog, W = 720, H = 480, top = Pr.reduce(function (s, x) { return s + x.m; }, 0), k = Math.sqrt(.3 * W * H / (Math.PI * top));
  var rr = Pr.map(function (x) { return Math.max(16, Math.sqrt(x.m) * k); });
  var pos = (p.ev.ilis && p.ev.ilis.pos) || Pr.map(function (x, j) { var t = j / Pr.length * Math.PI * 2; return [W / 2 + Math.cos(t) * 190, H / 2 + Math.sin(t) * 150]; });
  pos = pos.map(function (c) { return c.slice(); });
  g.innerHTML = basl(p, i) + '<div class="st-iki"><div><svg class="ax-tuval st-svg" viewBox="0 0 720 480"><rect width="720" height="480" fill="#FBF8F0"/><rect x="0" y="0" width="720" height="240" fill="rgba(46,94,120,.04)"/><rect x="0" y="240" width="720" height="240" fill="rgba(242,194,107,.14)"/><text x="12" y="20" font-size="11" font-weight="700" fill="#2E5E78">KUZEY · serin, dengeli ışık</text><text x="12" y="470" font-size="11" font-weight="700" fill="#8A6A1A">GÜNEY · güneş</text><text x="708" y="' + ({ G: 470, K: 20, D: 240, B: 240 }[a.yol]) + '" text-anchor="end" font-size="11" font-weight="700" fill="#6B7280">yol: ' + YON[a.yol] + '</text><g class="st-rl"></g><g class="st-bb"></g></svg><p class="at-not">Kesikli çizgi = istenen komşuluk; balonlar birbirine değince yeşile döner. Renkler zonu gösterir.</p><div class="ax-olc st-o"></div></div>' +
    '<div class="st-yanp"><div class="st-q"><p>Zonlar</p>' + Object.keys(ZON).map(function (z) { return '<span style="display:inline-flex;align-items:center;gap:6px;margin:0 10px 4px 0;font-size:13px"><i style="width:12px;height:12px;border-radius:50%;background:' + ZON[z][0] + '"></i>' + ZON[z][1] + '</span>'; }).join('') + '</div><div class="st-q"><p>İstenen komşuluklar</p><ul class="st-rel" style="margin:0;padding-left:18px;font-size:13px"></ul></div><div class="st-hik">' + X(TIP[p.tip].hik) + '</div><button type="button" class="at-btn pri" data-kontrol>Şemayı kaydet</button></div></div><div class="st-sonuc" hidden></div>';
  var svg = $('svg', g);
  var temas = function (x, y) { return Math.hypot(pos[x][0] - pos[y][0], pos[x][1] - pos[y][1]) - rr[x] - rr[y] <= 14 * tl(p); };
  var olc = function () {
    var rel = p.rel.filter(function (q) { return temas(q[0], q[1]); }).length / p.rel.length;
    var gL = Pr.map(function (x, j) { return j; }).filter(function (j) { return Pr[j].f.indexOf('g') >= 0; }), gun = gL.length ? gL.filter(function (j) { return pos[j][1] > H / 2; }).length / gL.length : 1;
    var nL = Pr.map(function (x, j) { return j; }).filter(function (j) { return Pr[j].f.indexOf('n') >= 0; }), kuz = nL.length ? nL.filter(function (j) { return pos[j][1] <= H / 2 + 20; }).length / nL.length : 1;
    var cak = 0; for (var x = 0; x < Pr.length; x++) for (var y = x + 1; y < Pr.length; y++) if (Math.hypot(pos[x][0] - pos[y][0], pos[x][1] - pos[y][1]) < (rr[x] + rr[y]) * .7) cak++;
    return { rel: rel, gun: gun, kuz: kuz, cak: cak };
  };
  var ciz = function () {
    $('.st-rl', svg).innerHTML = p.rel.map(function (q) { var ok = temas(q[0], q[1]); return '<line x1="' + pos[q[0]][0] + '" y1="' + pos[q[0]][1] + '" x2="' + pos[q[1]][0] + '" y2="' + pos[q[1]][1] + '" stroke="' + (ok ? '#2E8A5A' : '#C8573A') + '" stroke-width="' + (ok ? 3 : 2) + '"' + (ok ? '' : ' stroke-dasharray="6 5"') + '/>'; }).join('');
    $('.st-bb', svg).innerHTML = Pr.map(function (x, j) { var c = ZON[x.z][0], fs = Math.max(9, Math.min(13, rr[j] / 3.4)); return '<g data-bb="' + j + '" style="cursor:grab"><circle cx="' + pos[j][0] + '" cy="' + pos[j][1] + '" r="' + rr[j] + '" fill="' + c + '" fill-opacity=".22" stroke="' + c + '" stroke-width="2.4"/><text x="' + pos[j][0] + '" y="' + (pos[j][1] - 1) + '" text-anchor="middle" font-size="' + fs + '" font-weight="700" fill="#1B2433" pointer-events="none">' + X(x.ad.length > 16 ? x.ad.slice(0, 15) + '…' : x.ad) + '</text><text x="' + pos[j][0] + '" y="' + (pos[j][1] + fs + 1) + '" text-anchor="middle" font-size="' + (fs - 1) + '" fill="#5D6675" pointer-events="none">' + x.m + ' m²' + (x.f.indexOf('g') >= 0 ? ' ☀' : '') + (x.f.indexOf('n') >= 0 ? ' ◐' : '') + (x.f.indexOf('i') >= 0 ? ' 💧' : '') + '</text></g>'; }).join('');
    var o = olc();
    $('.st-rel', g).innerHTML = p.rel.map(function (q) { var ok = temas(q[0], q[1]); return '<li class="' + (ok ? 'iyi' : '') + '">' + (ok ? '✓ ' : '') + X(Pr[q[0]].ad) + ' ↔ ' + X(Pr[q[1]].ad) + '</li>'; }).join('');
    $('.st-o', g).innerHTML = [['Komşuluk', Math.round(o.rel * 100) + '%', o.rel >= .8], ['Güneş isteyenler güneyde (☀)', Math.round(o.gun * 100) + '%', o.gun >= .75], ['Kuzey ışığı isteyenler (◐)', Math.round(o.kuz * 100) + '%', o.kuz >= .75], ['Üst üste binen balon', o.cak, o.cak === 0]].map(function (r) { return '<div class="' + (r[2] ? 'ok' : 'no') + '"><small>' + X(r[0]) + '</small><b>' + r[1] + '</b></div>'; }).join('');
  };
  ciz();
  var akt = null;
  svg.addEventListener('pointerdown', function (e) { var b = e.target.closest('[data-bb]'); if (!b) return; var j = +b.getAttribute('data-bb'), c = U.nokta(svg, e); akt = { j: j, dx: c[0] - pos[j][0], dy: c[1] - pos[j][1] }; svg.setPointerCapture(e.pointerId); });
  svg.addEventListener('pointermove', function (e) { if (!akt) return; var c = U.nokta(svg, e), r = rr[akt.j]; pos[akt.j] = [Math.max(r, Math.min(W - r, c[0] - akt.dx)), Math.max(r, Math.min(H - r, c[1] - akt.dy))]; ciz(); });
  svg.addEventListener('pointerup', function () { akt = null; });
  $('[data-kontrol]', g).onclick = function () {
    var o = olc(), puan = o.rel * 55 + o.gun * 15 + o.kuz * 15 + (o.cak === 0 ? 15 : Math.max(0, 15 - o.cak * 5));
    evKaydet(p, 'ilis', { pos: pos.map(function (c) { return [Math.round(c[0]), Math.round(c[1])]; }) }, puan);
    sonuc(g, p, i, Math.round(puan), [[o.rel >= .8, 'İstenen komşulukların %' + Math.round(o.rel * 100) + '’i kuruldu'], [o.gun >= .75, 'Güneş isteyen mekânlar güneyde: %' + Math.round(o.gun * 100)], [o.kuz >= .75, 'Kuzey ışığı isteyen mekânlar kuzeyde: %' + Math.round(o.kuz * 100)], [o.cak === 0, o.cak ? o.cak + ' balon üst üste biniyor (mekânlar iç içe olamaz)' : 'Balonlar ayrık']]);
  };
};

/* ================= EVRE 5 · PLAN ŞEMASI ================= */
EVF.plan = function (g, p, i) {
  var B = bloklar(p), nk = katSay(B), Pr = p.prog, kay = p.ev.plan;
  var R = (kay && kay.R) ? kay.R.map(function (r) { return r ? { x: r.x, y: r.y, w: r.w, d: r.d, f: r.f } : null; }) : Pr.map(function () { return null; });
  var bx0 = Math.min.apply(null, B.map(function (b) { return b.x; })), by0 = Math.min.apply(null, B.map(function (b) { return b.y; })), bx1 = Math.max.apply(null, B.map(function (b) { return b.x + b.w; })), by1 = Math.max.apply(null, B.map(function (b) { return b.y + b.d; }));
  var V = gor(bx1 - bx0 + 4, by1 - by0 + 4, 720, 480, 30), X0 = bx0 - 2, Y0 = by0 - 2, kat = 0, sec = -1;
  var px = function (v) { return V.x(v - X0); }, py = function (v) { return V.y(v - Y0); };
  var boyut = function (m) { var w = U.yuv(Math.sqrt(m * 1.25), 1); return [w, U.yuv(m / w, 1)]; };
  g.innerHTML = basl(p, i) + '<div class="st-iki"><div><div class="st-kat"></div><svg class="ax-tuval st-svg" viewBox="0 0 720 480" style="margin-top:8px"><rect width="720" height="480" fill="#FBF8F0"/><g class="st-fp"></g><g class="st-rm"></g><text x="360" y="472" text-anchor="middle" font-size="11" font-weight="700" fill="#8A6A1A">GÜNEY ☀</text><text x="360" y="14" text-anchor="middle" font-size="11" font-weight="700" fill="#2E5E78">KUZEY</text></svg><p class="at-not">Listeden bir mekâna dokun: seçili kata yerleşir. Sürükle; çift tıkla ya da "Döndür" ile 90° çevir. Kalan boşluklar dolaşım (koridor, hol) olur.</p><div class="ax-olc st-o"></div></div>' +
    '<div class="st-yanp"><div class="st-q"><p>Mekânlar</p><div class="st-lst"></div><div class="at-row"><button type="button" class="at-btn ince" data-don>↻ Döndür</button><button type="button" class="at-btn ince" data-cik>Plandan çıkar</button></div></div><button type="button" class="at-btn pri" data-kontrol>Plan şemasını kaydet</button></div></div><div class="st-sonuc" hidden></div>';
  var svg = $('svg', g);
  var katB = function (f) { return B.filter(function (b) { return b.kat > f; }); };
  var icMi = function (r) { var L = katB(r.f), c = [[r.x + .05, r.y + .05], [r.x + r.w - .05, r.y + .05], [r.x + .05, r.y + r.d - .05], [r.x + r.w - .05, r.y + r.d - .05], [r.x + r.w / 2, r.y + r.d / 2]]; return c.every(function (q) { return L.some(function (b) { return icinde(b, q[0], q[1], .01); }); }); };
  var cakis = function (r, s) { if (!r || !s || r.f !== s.f) return 0; var w = Math.min(r.x + r.w, s.x + s.w) - Math.max(r.x, s.x), d = Math.min(r.y + r.d, s.y + s.d) - Math.max(r.y, s.y); return w > 0 && d > 0 ? w * d : 0; };
  var bitisik = function (r, s) { if (!r || !s || r.f !== s.f || cakis(r, s) > .5) return false; var gx = Math.max(r.x, s.x) - Math.min(r.x + r.w, s.x + s.w), gy = Math.max(r.y, s.y) - Math.min(r.y + r.d, s.y + s.d); return Math.max(gx, gy) <= 1.05 * tl(p) && (gx <= 0 || gy <= 0); };
  var olc = function () {
    var yer = R.filter(Boolean).length / Pr.length, ic = R.filter(Boolean), icOk = ic.length ? ic.filter(icMi).length / ic.length : 0, ca = 0, ta = 0;
    ic.forEach(function (r) { ta += r.w * r.d; }); for (var x = 0; x < R.length; x++) for (var y = x + 1; y < R.length; y++) ca += cakis(R[x], R[y]);
    var rel = p.rel.filter(function (q) { return bitisik(R[q[0]], R[q[1]]); }).length / p.rel.length;
    var gL = Pr.map(function (x, j) { return j; }).filter(function (j) { return Pr[j].f.indexOf('g') >= 0 && R[j]; }), gun = gL.length ? gL.filter(function (j) { var r = R[j], L = katB(r.f), gy = Math.max.apply(null, L.filter(function (b) { return icinde(b, r.x + r.w / 2, r.y + r.d / 2, .1); }).map(function (b) { return b.y + b.d; }).concat([-1])); return r.y + r.d >= gy - 1.2; }).length / gL.length : 1;
    var iL = Pr.map(function (x, j) { return j; }).filter(function (j) { return Pr[j].f.indexOf('i') >= 0 && R[j]; }), isl = 1;
    if (iL.length > 1) { var t = 0, n = 0; for (var a2 = 0; a2 < iL.length; a2++) for (var b2 = a2 + 1; b2 < iL.length; b2++) { var r1 = R[iL[a2]], r2 = R[iL[b2]]; t += Math.hypot(r1.x + r1.w / 2 - r2.x - r2.w / 2, r1.y + r1.d / 2 - r2.y - r2.d / 2); n++; } isl = Math.max(0, Math.min(1, 1 - (t / n - 6 * tl(p)) / 10)); }
    return { yer: yer, ic: icOk, cak: ta ? ca / ta : 0, rel: rel, gun: gun, isl: isl };
  };
  var ciz = function () {
    $('.st-kat', g).innerHTML = Array.apply(null, { length: nk }).map(function (x, f) { return '<button type="button" data-f="' + f + '" aria-pressed="' + (f === kat) + '">' + (f ? f + '. kat' : 'Zemin kat') + ' · ' + R.filter(function (r) { return r && r.f === f; }).length + '</button>'; }).join('');
    $$('[data-f]', g).forEach(function (b) { b.onclick = function () { kat = +b.getAttribute('data-f'); sec = -1; ciz(); }; });
    var fp = '';
    if (kat > 0) katB(kat - 1).forEach(function (b) { fp += '<rect x="' + px(b.x) + '" y="' + py(b.y) + '" width="' + b.w * V.s + '" height="' + b.d * V.s + '" fill="none" stroke="#B8AE98" stroke-dasharray="4 4"/>'; });
    katB(kat).forEach(function (b) { fp += '<rect x="' + px(b.x) + '" y="' + py(b.y) + '" width="' + b.w * V.s + '" height="' + b.d * V.s + '" fill="#fff" stroke="#16325C" stroke-width="5"/>'; });
    for (var gx = Math.ceil(X0); gx < X0 + (bx1 - bx0 + 4); gx++) fp += '<line x1="' + px(gx) + '" y1="' + py(Y0) + '" x2="' + px(gx) + '" y2="' + py(by1 + 2) + '" stroke="#16325C" stroke-opacity=".06"/>';
    for (var gy = Math.ceil(Y0); gy < Y0 + (by1 - by0 + 4); gy++) fp += '<line x1="' + px(X0) + '" y1="' + py(gy) + '" x2="' + px(bx1 + 2) + '" y2="' + py(gy) + '" stroke="#16325C" stroke-opacity=".06"/>';
    $('.st-fp', svg).innerHTML = fp;
    $('.st-rm', svg).innerHTML = R.map(function (r, j) { if (!r || r.f !== kat) return ''; var c = ZON[Pr[j].z][0], bad = !icMi(r) || R.some(function (s, k2) { return k2 !== j && cakis(r, s) > .05; }); return '<g data-rm="' + j + '" style="cursor:move"><rect x="' + px(r.x) + '" y="' + py(r.y) + '" width="' + r.w * V.s + '" height="' + r.d * V.s + '" fill="' + c + '" fill-opacity="' + (j === sec ? .45 : .26) + '" stroke="' + (bad ? '#C8573A' : c) + '" stroke-width="' + (j === sec ? 3.4 : 1.8) + '"' + (bad ? ' stroke-dasharray="6 4"' : '') + '/><text x="' + (px(r.x) + r.w * V.s / 2) + '" y="' + (py(r.y) + r.d * V.s / 2) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#1B2433" pointer-events="none">' + X(Pr[j].ad.length > 14 ? Pr[j].ad.slice(0, 13) + '…' : Pr[j].ad) + '</text><text x="' + (px(r.x) + r.w * V.s / 2) + '" y="' + (py(r.y) + r.d * V.s / 2 + 13) + '" text-anchor="middle" font-size="10" fill="#5D6675" pointer-events="none">' + Pr[j].m + ' m²</text></g>'; }).join('');
    $('.st-lst', g).innerHTML = Pr.map(function (x, j) { var r = R[j]; return '<button type="button" data-ek="' + j + '" class="' + (r ? 'yer' : '') + (j === sec ? ' sec' : '') + '"><i style="background:' + ZON[x.z][0] + '"></i><span>' + X(x.ad) + (x.f.indexOf('g') >= 0 ? ' ☀' : '') + (x.f.indexOf('i') >= 0 ? ' 💧' : '') + '</span><small>' + (r ? (r.f ? r.f + '. kat' : 'zemin') : x.m + ' m²') + '</small></button>'; }).join('');
    $$('[data-ek]', g).forEach(function (b) { b.onclick = function () { var j = +b.getAttribute('data-ek'); if (!R[j] || R[j].f !== kat) { var L = katB(kat), b0 = L[0] || B[0], sz = boyut(Pr[j].m); R[j] = { x: snap(b0.x + Math.max(0, (b0.w - sz[0]) / 2)), y: snap(b0.y + Math.max(0, (b0.d - sz[1]) / 2)), w: sz[0], d: sz[1], f: kat }; } sec = j; ciz(); }; });
    var o = olc();
    $('.st-o', g).innerHTML = [['Yerleşen mekân', Math.round(o.yer * 100) + '%', o.yer >= 1], ['Kütle içinde', Math.round(o.ic * 100) + '%', o.ic >= .95], ['Çakışma', Math.round(o.cak * 100) + '%', o.cak <= .02], ['Komşuluk', Math.round(o.rel * 100) + '%', o.rel >= .7], ['Güneş cephesi ☀', Math.round(o.gun * 100) + '%', o.gun >= .7], ['Islak hacim birlikteliği', Math.round(o.isl * 100) + '%', o.isl >= .7]].map(function (r) { return '<div class="' + (r[2] ? 'ok' : 'no') + '"><small>' + X(r[0]) + '</small><b>' + r[1] + '</b></div>'; }).join('');
  };
  ciz();
  var akt = null;
  svg.addEventListener('pointerdown', function (e) { var b = e.target.closest('[data-rm]'); if (!b) { sec = -1; ciz(); return; } var j = +b.getAttribute('data-rm'), c = U.nokta(svg, e); sec = j; akt = { j: j, dx: V.mx(c[0]) + X0 - R[j].x, dy: V.my(c[1]) + Y0 - R[j].y }; svg.setPointerCapture(e.pointerId); });
  svg.addEventListener('pointermove', function (e) { if (!akt) return; var c = U.nokta(svg, e), r = R[akt.j]; r.x = snap(V.mx(c[0]) + X0 - akt.dx); r.y = snap(V.my(c[1]) + Y0 - akt.dy); ciz(); });
  svg.addEventListener('pointerup', function () { if (akt) { akt = null; ciz(); } });
  var don = function () { if (sec < 0 || !R[sec]) return; var r = R[sec], w = r.w; r.w = r.d; r.d = w; ciz(); };
  svg.addEventListener('dblclick', don); $('[data-don]', g).onclick = don;
  $('[data-cik]', g).onclick = function () { if (sec >= 0) { R[sec] = null; sec = -1; ciz(); } };
  $('[data-kontrol]', g).onclick = function () {
    var o = olc(); if (!o.yer) { A.toast('Önce mekânları plana yerleştir.'); return; }
    var puan = (o.yer * 25 + o.ic * 25 + Math.max(0, 1 - o.cak * 5) * 15 + o.rel * 15 + o.gun * 10 + o.isl * 10) * (o.cak > .15 ? .6 : 1);
    evKaydet(p, 'plan', { R: R.map(function (r) { return r ? { x: r.x, y: r.y, w: r.w, d: r.d, f: r.f } : null; }) }, puan);
    sonuc(g, p, i, Math.round(puan), [[o.yer >= 1, 'Mekânların %' + Math.round(o.yer * 100) + '’i yerleşti'], [o.ic >= .95, 'Kütle içinde kalan: %' + Math.round(o.ic * 100)], [o.cak <= .02, 'Çakışma oranı %' + Math.round(o.cak * 100)], [o.rel >= .7, 'Bitişik kurulan komşuluk: %' + Math.round(o.rel * 100)], [o.gun >= .7, 'Güney cephesine dokunan güneşli mekân: %' + Math.round(o.gun * 100)], [o.isl >= .7, 'Islak hacimler bir arada: %' + Math.round(o.isl * 100) + ' (ortak tesisat şaftı)']]);
  };
};

/* ================= EVRE 6 · AKS VE TAŞIYICI ================= */
EVF.aks = function (g, p, i) {
  var B = bloklar(p), nk = katSay(B), kay = p.ev.aks || {}, bx0 = Math.min.apply(null, B.map(function (b) { return b.x; })), by0 = Math.min.apply(null, B.map(function (b) { return b.y; })), W = Math.max.apply(null, B.map(function (b) { return b.x + b.w; })) - bx0, L = Math.max.apply(null, B.map(function (b) { return b.y + b.d; })) - by0;
  var nx = kay.nx || Math.max(1, Math.round(W / 5)), ny = kay.ny || Math.max(1, Math.round(L / 5)), sis = kay.sis || null;
  var buyuk = p.prog.reduce(function (m, x) { return Math.max(m, x.m); }, 0), buyukAc = Math.sqrt(buyuk / 1.25), oranMax = zr(p) === 'zor' ? 1.3 : zr(p) === 'kolay' ? 1.8 : 1.5;
  var V = gor(W + 4, L + 4, 720, 440, 40), px = function (v) { return V.x(v - bx0 + 2); }, py = function (v) { return V.y(v - by0 + 2); };
  g.innerHTML = basl(p, i) + '<div class="st-iki"><div><svg class="ax-tuval" viewBox="0 0 720 440"><rect width="720" height="440" fill="#FBF8F0"/><g class="st-ak"></g></svg><div class="ax-sl" style="margin-top:8px"><span>X yönünde açıklık sayısı</span><input type="range" min="1" max="12" value="' + nx + '" data-nx><output data-onx></output></div><div class="ax-sl" style="margin-top:6px"><span>Y yönünde açıklık sayısı</span><input type="range" min="1" max="12" value="' + ny + '" data-ny><output data-ony></output></div><div class="ax-olc st-o" style="margin-top:8px"></div></div>' +
    '<div class="st-yanp"><div class="st-q"><p>Taşıyıcı sistem</p><div class="st-sis">' + Object.keys(SIS).map(function (k) { var s = SIS[k]; return '<button type="button" data-sis="' + k + '" aria-pressed="' + (sis === k) + '"><b>' + X(s.ad) + '</b><small>ekonomik açıklık ' + tr(s.ac[0], 1) + '–' + tr(s.ac[1], 1) + ' m · ' + s.kat[0] + '–' + s.kat[1] + ' kat</small></button>'; }).join('') + '</div></div><div class="st-q"><p>Projende</p><p class="at-not" style="margin:0">' + nk + ' kat · en büyük mekân ' + X(p.prog.filter(function (x) { return x.m === buyuk; })[0].ad) + ' (' + buyuk + ' m², yaklaşık ' + tr(buyukAc, 1) + ' m açıklık ister). TBDY 2018’e göre düzenli, simetrik ve sürekli aks deprem davranışını iyileştirir.</p></div><button type="button" class="at-btn pri" data-kontrol>Taşıyıcı sistemi kaydet</button></div></div><div class="st-sonuc" hidden></div>';
  var olc = function () {
    var lx = W / nx, ly = L / ny, S = SIS[sis] || null, mx = Math.max(lx, ly);
    var acOk = S ? [lx, ly].filter(function (l) { return l >= S.ac[0] - .01 && l <= S.ac[1] + .01; }).length / 2 : 0;
    var katOk = S ? nk >= S.kat[0] && nk <= S.kat[1] : false, salon = S ? (buyukAc <= S.ac[1] + 1.5 || sis === 'ce') : false;
    var oran = Math.max(lx, ly) / Math.min(lx, ly);
    return { lx: lx, ly: ly, S: S, acOk: acOk, katOk: katOk, salon: salon, oran: oran, kh: S ? mx / S.h : 0, dos: S ? Math.max(.12, mx / S.dos) : 0 };
  };
  var ciz = function () {
    var h = '', o = olc();
    B.forEach(function (b) { h += '<rect x="' + px(b.x) + '" y="' + py(b.y) + '" width="' + b.w * V.s + '" height="' + b.d * V.s + '" fill="rgba(22,50,92,.06)" stroke="#16325C" stroke-width="2"/>'; });
    for (var ix = 0; ix <= nx; ix++) { var x = bx0 + ix * W / nx; h += '<line x1="' + px(x) + '" y1="' + (py(by0) - 26) + '" x2="' + px(x) + '" y2="' + (py(by0 + L) + 10) + '" stroke="#C8573A" stroke-width="1" stroke-dasharray="14 4 2 4"/><circle cx="' + px(x) + '" cy="' + (py(by0) - 34) + '" r="10" fill="#fff" stroke="#C8573A"/><text x="' + px(x) + '" y="' + (py(by0) - 30) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#C8573A">' + (ix + 1) + '</text>'; }
    for (var iy = 0; iy <= ny; iy++) { var y = by0 + iy * L / ny; h += '<line x1="' + (px(bx0) - 26) + '" y1="' + py(y) + '" x2="' + (px(bx0 + W) + 10) + '" y2="' + py(y) + '" stroke="#C8573A" stroke-width="1" stroke-dasharray="14 4 2 4"/><circle cx="' + (px(bx0) - 34) + '" cy="' + py(y) + '" r="10" fill="#fff" stroke="#C8573A"/><text x="' + (px(bx0) - 34) + '" y="' + (py(y) + 4) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#C8573A">' + 'ABCDEFGHIJKLM'[iy] + '</text>'; }
    var kn = 0;
    for (ix = 0; ix <= nx; ix++) for (iy = 0; iy <= ny; iy++) { var cx = bx0 + ix * W / nx, cy = by0 + iy * L / ny; if (B.some(function (b) { return icinde(b, cx, cy, .01); })) { kn++; h += '<rect x="' + (px(cx) - 5) + '" y="' + (py(cy) - 5) + '" width="10" height="10" fill="#16325C"/>'; } }
    h += '<text x="' + ((px(bx0) + px(bx0 + W / nx)) / 2) + '" y="' + (py(by0 + L) + 26) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#1B2433">' + tr(o.lx) + ' m</text><text x="' + (px(bx0 + W) + 24) + '" y="' + ((py(by0) + py(by0 + L / ny)) / 2 + 4) + '" font-size="11" font-weight="700" fill="#1B2433">' + tr(o.ly) + ' m</text>';
    $('.st-ak', g).innerHTML = h;
    $('[data-onx]', g).textContent = nx + ' × ' + tr(o.lx) + ' m'; $('[data-ony]', g).textContent = ny + ' × ' + tr(o.ly) + ' m';
    $('.st-o', g).innerHTML = [['Sistem', o.S ? o.S.ad : 'seçilmedi', !!o.S], ['Açıklık aralığı', o.S ? Math.round(o.acOk * 100) + '%' : '–', o.acOk >= 1], ['Kat sayısına uygun', o.S ? (o.katOk ? 'evet' : 'hayır') : '–', o.katOk], ['Büyük mekân', o.S ? (o.salon ? 'geçilebilir' : 'zor') : '–', o.salon], ['Açıklık oranı', tr(o.oran) + ' (≤ ' + tr(oranMax, 1) + ')', o.oran <= oranMax], ['Kolon sayısı (kat başı)', kn, true], ['Kiriş h ≈ L/' + (o.S ? o.S.h : '–'), o.S ? tr(o.kh * 100, 0) + ' cm' : '–', true], ['Döşeme ≈', o.S ? tr(o.dos * 100, 0) + ' cm' : '–', true]].map(function (r) { return '<div class="' + (r[2] ? 'ok' : 'no') + '"><small>' + X(r[0]) + '</small><b>' + X(r[1]) + '</b></div>'; }).join('');
  };
  ciz();
  $('[data-nx]', g).oninput = function () { nx = +this.value; ciz(); };
  $('[data-ny]', g).oninput = function () { ny = +this.value; ciz(); };
  $$('[data-sis]', g).forEach(function (b) { b.onclick = function () { sis = b.getAttribute('data-sis'); $$('[data-sis]', g).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); ciz(); }; });
  $('[data-kontrol]', g).onclick = function () {
    if (!sis) { A.toast('Önce bir taşıyıcı sistem seç.'); return; }
    var o = olc(), puan = o.acOk * 40 + (o.katOk ? 25 : 0) + (o.salon ? 15 : 0) + (o.oran <= oranMax ? 20 : Math.max(0, 20 - (o.oran - oranMax) * 20));
    evKaydet(p, 'aks', { nx: nx, ny: ny, sis: sis, dos: U.yuv(o.dos, 2) }, puan);
    sonuc(g, p, i, Math.round(puan), [[o.acOk >= 1, 'Açıklıklar ' + tr(o.lx) + ' × ' + tr(o.ly) + ' m; ' + o.S.ad + ' için ekonomik aralık ' + tr(o.S.ac[0], 1) + '–' + tr(o.S.ac[1], 1) + ' m'], [o.katOk, nk + ' kat için sistem ' + (o.katOk ? 'uygun' : 'uygun değil (' + o.S.kat[0] + '–' + o.S.kat[1] + ' kat)')], [o.salon, 'En büyük mekân ' + (o.salon ? 'kolonsuz ya da tek ara kolonla geçilebilir' : 'bu sistemle kolonsuz geçilemez; çelik ya da ara kolon düşün')], [o.oran <= oranMax, 'X/Y açıklık oranı ' + tr(o.oran) + (o.oran > 1.5 ? ' (döşeme tek yönlü çalışır; aks dengesini gözden geçir)' : '')], [true, 'Ön boyut: kiriş ≈ ' + tr(o.kh * 100, 0) + ' cm, döşeme ≈ ' + tr(o.dos * 100, 0) + ' cm']]);
  };
};

/* ================= EVRE 7 · KESİT VE MERDİVEN ================= */
var kesitSVG = function (p, kh, n, a, o) {
  o = o || {}; var B = bloklar(p), nk = Math.max(1, katSay(B)), dos = (p.ev.aks && p.ev.aks.dos) || .15, W = o.w || 720, H = o.h || 420;
  var gen = B.length ? Math.max.apply(null, B.map(function (b) { return b.x + b.w; })) - Math.min.apply(null, B.map(function (b) { return b.x; })) : 10;
  gen = Math.max(8, Math.min(gen, 40)); var top = nk * kh + 1.2, s = Math.min((W - 120) / (gen + 8), (H - 70) / (top + 2)), ox = 60, gy = H - 40, X2 = function (v) { return ox + (v + 4) * s; }, Y2 = function (v) { return gy - v * s; };
  var e = p.arsa.egim / 100, h = '<svg class="' + (o.cls || 'ax-tuval') + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="kesit">' + A.CZ_DESEN + '<rect width="' + W + '" height="' + H + '" fill="#FBF8F0"/>';
  h += '<polygon points="' + ox + ',' + (gy + e * 4 * s) + ' ' + X2(gen + 4) + ',' + (gy - e * (gen + 4) * s * .3) + ' ' + X2(gen + 4) + ',' + H + ' ' + ox + ',' + H + '" fill="url(#cz-toprak)" stroke="#8A6A3E" stroke-width="1.5"/>';
  for (var f = 0; f <= nk; f++) { var z = f * kh; h += '<rect x="' + X2(0) + '" y="' + (Y2(z) - (f ? 0 : 0)) + '" width="' + gen * s + '" height="' + Math.max(3, dos * s) + '" fill="url(#cz-beton)" stroke="#16325C" stroke-width="2"/>'; if (f < nk) { h += '<rect x="' + X2(0) + '" y="' + Y2(z + kh) + '" width="' + (.25 * s) + '" height="' + (kh * s) + '" fill="#16325C"/><rect x="' + (X2(gen) - .25 * s) + '" y="' + Y2(z + kh) + '" width="' + (.25 * s) + '" height="' + (kh * s) + '" fill="#16325C"/><rect x="' + (X2(gen) - .3 * s) + '" y="' + Y2(z + kh * .85) + '" width="' + (.4 * s) + '" height="' + (kh * .55 * s) + '" fill="#BFD7EA" stroke="#16325C"/>'; h += '<text x="' + (X2(gen) + 14) + '" y="' + (Y2(z) + 4) + '" font-size="11" fill="#16325C">▽ ' + (z >= 0 ? '+' : '') + tr(z, 2) + '</text>'; } }
  h += '<rect x="' + X2(0) + '" y="' + Y2(nk * kh + 1) + '" width="' + (.2 * s) + '" height="' + (s) + '" fill="#16325C"/><rect x="' + (X2(gen) - .2 * s) + '" y="' + Y2(nk * kh + 1) + '" width="' + (.2 * s) + '" height="' + s + '" fill="#16325C"/><text x="' + (X2(gen) + 14) + '" y="' + (Y2(nk * kh) + 4) + '" font-size="11" fill="#16325C">▽ +' + tr(nk * kh, 2) + '</text>';
  if (n && a) { var r = kh / n, sx = X2(gen * .25), sy = Y2(0), d2 = ''; d2 = 'M' + sx + ' ' + sy; var yar = Math.ceil(n / 2); for (var k2 = 0; k2 < yar; k2++) { d2 += 'v' + (-r * s).toFixed(2) + 'h' + (a / 100 * s).toFixed(2); } h += '<path d="' + d2 + '" fill="none" stroke="#C8573A" stroke-width="2.2"/>'; var px2 = sx + yar * a / 100 * s, py2 = sy - yar * r * s; h += '<rect x="' + px2 + '" y="' + py2 + '" width="' + (1.2 * s) + '" height="4" fill="#C8573A"/>'; var d3 = 'M' + (px2) + ' ' + py2; for (k2 = yar; k2 < n; k2++) d3 += 'v' + (-r * s).toFixed(2) + 'h' + (-a / 100 * s).toFixed(2); h += '<path d="' + d3 + '" fill="none" stroke="#C8573A" stroke-width="2.2" opacity=".55"/><text x="' + sx + '" y="' + (sy + 16) + '" font-size="11" font-weight="700" fill="#C8573A">' + n + ' rıht × ' + tr(r * 100, 1) + ' cm · basamak ' + a + ' cm</text>'; }
  h += '<line x1="30" y1="' + Y2(0) + '" x2="30" y2="' + Y2(kh) + '" stroke="#1B2433"/><text x="26" y="' + Y2(kh / 2) + '" font-size="11" text-anchor="end" transform="rotate(-90 26 ' + Y2(kh / 2) + ')" fill="#1B2433">' + tr(kh, 2) + ' m</text>';
  return h + '</svg>';
};
EVF.kesit = function (g, p, i) {
  var T = TIP[p.tip], B = bloklar(p), nk = Math.max(1, katSay(B)), kay = p.ev.kesit || {}, kh = kay.kh || T.kh, n = kay.n || Math.round(kh / .17), a = kay.a || 28, konut = p.tip === 'konut' || p.tip === 'afet';
  var rMax = konut ? 18 : 17, aMin = konut ? 27 : 28, khMin = konut ? 2.8 : 3.0, blA = zr(p) === 'zor' ? 61 : 60, blB = zr(p) === 'zor' ? 63 : 64;
  g.innerHTML = basl(p, i) + '<div class="st-iki"><div><div class="st-ks"></div><div class="ax-sl" style="margin-top:8px"><span>Kat yüksekliği (döşemeden döşemeye)</span><input type="range" min="2.6" max="4.8" step="0.05" value="' + kh + '" data-kh><output data-okh></output></div><div class="ax-sl" style="margin-top:6px"><span>Bir kattaki rıht sayısı</span><input type="range" min="10" max="34" value="' + n + '" data-n><output data-on></output></div><div class="ax-sl" style="margin-top:6px"><span>Basamak genişliği (a)</span><input type="range" min="22" max="36" value="' + a + '" data-a><output data-oa></output></div><div class="ax-olc st-o" style="margin-top:8px"></div></div>' +
    '<div class="st-yanp"><div class="st-q"><p>Kurallar (' + (konut ? 'konut' : 'genel kullanım') + ')</p><ul style="margin:0;padding-left:18px;font-size:13px"><li>Blondel: 2r + a = ' + blA + '–' + blB + ' cm (adım boyu)</li><li>Rıht r ≤ ' + rMax + ' cm, basamak a ≥ ' + aMin + ' cm (ortak merdiven; Planlı Alanlar İmar Yönetmeliği, güncel metni kontrol et)</li><li>Kat yüksekliği ≥ ' + tr(khMin, 2) + ' m</li><li>Toplam yükseklik ≤ Hmax ' + tr(p.imar.hmax, 1) + ' m</li></ul></div><div class="st-hik">Hoca notu: Rıht sayısı tam sayı olmak zorunda, kat yüksekliği değil. Önce kat yüksekliğini seç, sonra rıhtı ona böl.</div><button type="button" class="at-btn pri" data-kontrol>Kesiti kaydet</button></div></div><div class="st-sonuc" hidden></div>';
  var olc = function () { var r = kh / n * 100, bl = 2 * r + a; return [['Rıht yüksekliği', tr(r, 1) + ' cm', r <= rMax + .01 && r >= 14.5], ['Basamak genişliği', a + ' cm', a >= aMin], ['2r + a (Blondel)', tr(bl, 1) + ' cm', bl >= blA && bl <= blB], ['Kat yüksekliği', tr(kh, 2) + ' m', kh >= khMin - .001], ['Bina yüksekliği', tr(nk * kh, 2) + ' / ' + tr(p.imar.hmax, 1) + ' m', nk * kh <= p.imar.hmax + .001], ['Merdiven boyu (kol)', tr((n - 1) * a / 100, 2) + ' m', true]]; };
  var ciz = function () { $('.st-ks', g).innerHTML = kesitSVG(p, kh, n, a); $('[data-okh]', g).textContent = tr(kh, 2) + ' m'; $('[data-on]', g).textContent = n + ' rıht'; $('[data-oa]', g).textContent = a + ' cm'; $('.st-o', g).innerHTML = olc().map(function (r) { return '<div class="' + (r[2] ? 'ok' : 'no') + '"><small>' + X(r[0]) + '</small><b>' + X(r[1]) + '</b></div>'; }).join(''); };
  ciz();
  $('[data-kh]', g).oninput = function () { kh = +this.value; ciz(); }; $('[data-n]', g).oninput = function () { n = +this.value; ciz(); }; $('[data-a]', g).oninput = function () { a = +this.value; ciz(); };
  $('[data-kontrol]', g).onclick = function () { var O = olc().slice(0, 5), puan = O.filter(function (o) { return o[2]; }).length / O.length * 100; evKaydet(p, 'kesit', { kh: U.yuv(kh, 2), n: n, a: a }, puan); sonuc(g, p, i, Math.round(puan), O.map(function (o) { return [o[2], o[0] + ': ' + o[1]]; })); };
};

/* ================= EVRE 8 · İMAR KONTROLÜ ================= */
EVF.imar = function (g, p, i) {
  var a = p.arsa, I = p.imar, T = TIP[p.tip], B = bloklar(p), Aa = a.G * a.D, tb = taban(B), ins = insaat(B), kh = khOf(p), nk = katSay(B), dg = yyDogru(p);
  var r = U.rng(p.id + 'imar'), kot = U.yuv(.15 * (2 + Math.floor(r() * 4)), 2), ot = otopark(p, ins), ramp = kot / .08;
  var ic = B.every(function (b) { return b.x >= dg[0] - .01 && b.y >= dg[1] - .01 && b.x + b.w <= dg[2] + .01 && b.y + b.d <= dg[3] + .01; });
  var S = [['tb', 'Taban alanın (m²)', 'Bloklar çakışıyorsa çakışan alanı bir kez say. Bloklar: ' + B.map(function (b, j) { return 'ABCD'[j] + ' ' + tr(b.w, 1) + '×' + tr(b.d, 1) + ' (' + b.kat + ' kat, x=' + tr(b.x, 1) + ', y=' + tr(b.y, 1) + ')'; }).join(' · '), tb, Math.max(1, tb * .03 * tl(p))],
    ['ks', 'Gerçekleşen emsalin (toplam inşaat alanı ÷ arsa alanı)', 'Arsa ' + tr(a.G, 1) + ' × ' + tr(a.D, 1) + ' = ' + tr(Aa, 1) + ' m². İki ondalık yaz.', ins / Aa, .02],
    ['ot', 'Otopark ihtiyacı (araç)', T.ot ? 'Bu yapı tipi için kabul: her ' + T.ot + ' m² inşaat alanı için 1 araç (yukarı yuvarla). Gerçek oranı belediyenin otopark yönetmeliğinden kontrol et.' : 'Müstakil konut ve küçük yapı: 1 araç kabul edilir.', ot, 0],
    ['rp', 'Engelli rampasının en kısa yatay uzunluğu (m)', 'Giriş kotu ±0,00 tabii zeminden +' + tr(kot, 2) + ' m yukarıda; rampa eğimi en çok %8. İki ondalık yaz.', ramp, .06]];
  if (zr(p) === 'zor') S.push(['ky', 'Kullanıcı yükü (kişi)', 'Yangın hesabı: kişi başı 10 m² kabul et (gerçekte kullanım sınıfına göre Binaların Yangından Korunması Hakkında Yönetmelik tablosundan alınır). Toplam inşaat alanını 10’a böl, aşağı yuvarla.', Math.floor(ins / 10), 0]);
  g.innerHTML = basl(p, i) + '<div class="st-iki"><div class="st-form">' + S.map(function (s) { return '<label><span><b>' + X(s[1]) + '</b></span><input class="ax-inp" inputmode="decimal" data-iq="' + s[0] + '" placeholder="?"><em data-ie="' + s[0] + '" style="font-style:normal;font:600 13px var(--mono)"></em><small>' + X(s[2]) + '</small></label>'; }).join('') + '<div class="ax-olc st-o"></div></div><div class="st-yanp">' + kunyeImar(p) + '<div class="st-q" style="padding:6px">' + yapi(p, { w: 320, h: 240 }) + '</div><button type="button" class="at-btn pri" data-kontrol>Hesapları kontrol et</button></div></div><div class="st-sonuc" hidden></div>';
  $('[data-kontrol]', g).onclick = function () {
    var d = 0, not = [];
    S.forEach(function (s) { var el = $('[data-iq="' + s[0] + '"]', g), v = parseFloat(String(el.value).replace(',', '.')), ok = isFinite(v) && Math.abs(v - s[3]) <= s[4] + 1e-9; el.classList.add(ok ? 'iyi' : 'zay'); $('[data-ie="' + s[0] + '"]', g).textContent = '= ' + tr(s[3], s[0] === 'ot' ? 0 : 2); if (ok) d++; not.push([ok, s[1] + ': ' + tr(s[3], s[0] === 'ot' ? 0 : 2)]); });
    var U2 = [['TAKS', tr(tb / Aa) + ' ≤ ' + tr(I.taks), tb / Aa <= I.taks + .001], ['KAKS', tr(ins / Aa) + ' ≤ ' + tr(I.kaks), ins / Aa <= I.kaks + .001], ['Hmax', tr(nk * kh, 2) + ' ≤ ' + tr(I.hmax, 1) + ' m', nk * kh <= I.hmax + .001], ['Çekme mesafeleri', ic ? 'uygun' : 'aşılıyor', ic]].concat(a.agac ? [['Korunan ağaç', agacCak(B, a) ? 'taca giriyor' : 'korunuyor', !agacCak(B, a)]] : []);
    $('.st-o', g).innerHTML = U2.map(function (u) { return '<div class="' + (u[2] ? 'ok' : 'no') + '"><small>' + X(u[0]) + '</small><b>' + X(u[1]) + '</b></div>'; }).join('');
    var uy = U2.filter(function (u) { return u[2]; }).length, puan = d / S.length * 60 + uy / U2.length * 40;
    this.disabled = true; evKaydet(p, 'imar', { d: d, uy: uy }, puan);
    sonuc(g, p, i, Math.round(puan), not.concat(U2.map(function (u) { return [u[2], u[0] + ': ' + u[1]]; })));
  };
};

/* ================= EVRE 9 · PAFTA VE JÜRİ ================= */
var planMini = function (p, f, W, H) {
  var B = bloklar(p), R = (p.ev.plan && p.ev.plan.R) || [], bx0 = Math.min.apply(null, B.map(function (b) { return b.x; })), by0 = Math.min.apply(null, B.map(function (b) { return b.y; })), bw = Math.max.apply(null, B.map(function (b) { return b.x + b.w; })) - bx0, bd = Math.max.apply(null, B.map(function (b) { return b.y + b.d; })) - by0;
  var s = Math.min((W - 20) / bw, (H - 20) / bd), ox = (W - bw * s) / 2, oy = (H - bd * s) / 2, x = function (v) { return ox + (v - bx0) * s; }, y = function (v) { return oy + (v - by0) * s; }, h = '';
  B.filter(function (b) { return b.kat > f; }).forEach(function (b) { h += '<rect x="' + x(b.x) + '" y="' + y(b.y) + '" width="' + b.w * s + '" height="' + b.d * s + '" fill="#fff" stroke="#16325C" stroke-width="3"/>'; });
  R.forEach(function (r, j) { if (!r || r.f !== f) return; var c = ZON[p.prog[j].z][0]; h += '<rect x="' + x(r.x) + '" y="' + y(r.y) + '" width="' + r.w * s + '" height="' + r.d * s + '" fill="' + c + '" fill-opacity=".2" stroke="#16325C" stroke-width="1"/><text x="' + (x(r.x) + r.w * s / 2) + '" y="' + (y(r.y) + r.d * s / 2 + 3) + '" text-anchor="middle" font-size="' + Math.max(6, Math.min(9, s * 1.1)) + '" fill="#1B2433">' + X(p.prog[j].ad.split(' ')[0]) + '</text>'; });
  return '<svg viewBox="0 0 ' + W + ' ' + H + '">' + h + '</svg>';
};
var vaziyet = function (p, W, H) { var a = p.arsa, V = { s: Math.min((W - 20) / a.G, (H - 20) / a.D) }, ox = (W - a.G * V.s) / 2, oy = (H - a.D * V.s) / 2, h = '<rect x="' + ox + '" y="' + oy + '" width="' + a.G * V.s + '" height="' + a.D * V.s + '" fill="#EEF2E4" stroke="#16325C" stroke-width="1.5"/>'; bloklar(p).forEach(function (b) { h += '<rect x="' + (ox + b.x * V.s) + '" y="' + (oy + b.y * V.s) + '" width="' + b.w * V.s + '" height="' + b.d * V.s + '" fill="#16325C" fill-opacity="' + (.25 + b.kat * .12) + '" stroke="#16325C"/>'; }); return '<svg viewBox="0 0 ' + W + ' ' + H + '">' + h + '</svg>'; };
var kavramMini = function (p, W, H) { var a = p.arsa, s = Math.min((W - 10) / a.G, (H - 10) / a.D), ox = (W - a.G * s) / 2, oy = (H - a.D * s) / 2, iz = (p.ev.kavram && p.ev.kavram.iz) || []; return '<svg viewBox="0 0 ' + W + ' ' + H + '"><rect x="' + ox + '" y="' + oy + '" width="' + a.G * s + '" height="' + a.D * s + '" fill="none" stroke="#B8AE98" stroke-dasharray="3 3"/>' + iz.map(function (L) { return '<polyline points="' + L.map(function (c) { return (ox + c[0] * s).toFixed(1) + ',' + (oy + c[1] * s).toFixed(1); }).join(' ') + '" fill="none" stroke="#1B2433" stroke-width="' + ((L.w || 2) * .6) + '" stroke-linecap="round"/>'; }).join('') + '</svg>'; };
var ic = function (svg, x, y, w, h) { return svg.replace('<svg ', '<svg x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" '); };
var pafta = function (p) {
  var ks = p.ev.kesit || {}, kv = p.ev.kavram || {}, kvAd = kv.k ? (KAV.filter(function (k) { return k[0] === kv.k; })[0] || [0, ''])[1] : '', h = '<svg class="st-pafta" viewBox="0 0 841 594" role="img" aria-label="pafta"><rect width="841" height="594" fill="#fff"/><rect x="14" y="14" width="813" height="566" fill="none" stroke="#16325C" stroke-width="1.5"/>';
  var bas = function (x, y, t) { return '<text x="' + x + '" y="' + y + '" font-size="10" font-weight="800" fill="#16325C" letter-spacing=".08em">' + X(t.toUpperCase()) + '</text>'; };
  h += bas(28, 36, 'aksonometri') + ic(yapi(p, { w: 440, h: 300, tum: true }), 24, 40, 420, 286);
  h += bas(460, 36, 'vaziyet planı') + ic(vaziyet(p, 200, 150), 456, 42, 190, 140);
  h += bas(660, 36, 'kavram · ' + kvAd) + ic(kavramMini(p, 160, 150), 656, 42, 156, 140);
  h += bas(460, 206, 'zemin kat planı') + ic(planMini(p, 0, 352, 180), 456, 212, 352, 178);
  h += bas(28, 346, 'kesit A-A') + ic(kesitSVG(p, ks.kh || khOf(p), ks.n, ks.a, { w: 720, h: 420, cls: '' }), 24, 350, 410, 224);
  h += '<rect x="456" y="404" width="357" height="162" fill="#F4F0E4" stroke="#16325C"/>';
  h += '<text x="470" y="430" font-size="18" font-weight="800" fill="#16325C">' + X(p.ad) + '</text><text x="470" y="450" font-size="11" fill="#1B2433">' + X(TIP[p.tip].ad) + ' · ' + X(p.sehir) + ' · ' + X(IKLIM[p.iklim].ad) + ' iklim</text>';
  h += '<text x="470" y="472" font-size="10.5" fill="#5D6675">' + X(kv.c ? (kv.c.length > 70 ? kv.c.slice(0, 68) + '…' : kv.c) : '') + '</text>';
  var B = bloklar(p), Aa = p.arsa.G * p.arsa.D;
  h += '<text x="470" y="498" font-size="10" fill="#1B2433" font-family="JetBrains Mono,monospace">Arsa ' + tr(Aa, 0) + ' m² · taban ' + tr(taban(B), 0) + ' m² · inşaat ' + tr(insaat(B), 0) + ' m²</text><text x="470" y="514" font-size="10" fill="#1B2433" font-family="JetBrains Mono,monospace">TAKS ' + tr(taban(B) / Aa) + ' · KAKS ' + tr(insaat(B) / Aa) + ' · ' + katSay(B) + ' kat · ' + (p.ev.aks ? SIS[p.ev.aks.sis].ad : '') + '</text>';
  h += '<text x="470" y="548" font-size="10" fill="#5D6675">öğrenci: ' + X(A.xp().ad) + ' · Acadex Atölye · ölçeksiz sunum paftası</text>';
  return h + '</svg>';
};
EVF.juri = function (g, p, i) {
  var ik = IKLIM[p.iklim], sis = p.ev.aks ? p.ev.aks.sis : 'ba', B = bloklar(p), Aa = p.arsa.G * p.arsa.D, ks = insaat(B) / Aa, kaks = p.imar.kaks, cev = {};
  var SIS_YANLIS = ['En ucuz olduğu için; deprem ve açıklık hesabına gerek yoktur.', 'Görünüşü daha modern olduğu için; taşıyıcı sistem biçimi etkilemez.', 'Yönetmelik yalnız bu sisteme izin verdiği için.', 'Kolonları cephede gizlemek kolay olduğu için.'];
  var S = [
    karSik(['Jüri: "' + p.sehir + ' ' + ik.ad + ' iklimde. Kütlen ve cephen buna nasıl cevap veriyor?"', Object.keys(IKLIM).map(function (k) { return IKLIM[k].st; }), Object.keys(IKLIM).indexOf(p.iklim), ik.st]),
    karSik(['Jüri: "Neden ' + SIS[sis].ad.toLocaleLowerCase('tr') + ' seçtin?"', [SIS[sis].neden].concat(SIS_YANLIS.slice(0, 4)), 0, SIS[sis].neden]),
    karSik(['Jüri: "Islak hacimlerini neden bir arada topladın?"', ['Ortak tesisat şaftı: boru yolları kısalır, maliyet ve sızıntı riski azalır, bakım kolaylaşır.', 'Güneşi en çok onlar istediği için.', 'Yönetmelik ıslak hacimlerin bitişik olmasını zorunlu kıldığı için.', 'Planı simetrik göstermek için.', 'Aslında fark etmez; tesisat her yerden geçer.'], 0, 'Islak hacimleri bir arada ve katlar arasında üst üste toplamak tesisatı kısaltır, şaftı ortaklaştırır.']),
    karSik(['Jüri: "Gerçekleşen emsalin ' + tr(ks) + ', izin verilen ' + tr(kaks) + '. Bu ne anlama geliyor?"', ks <= kaks + .001 ? ['İzin verilen toplam inşaat alanının altında kaldım; programı karşılayıp ' + tr((kaks - ks) * Aa, 0) + ' m² hakkı bahçe ve açık alan için kullanmadım.', 'Emsali aşıyorum; projeyi küçültmem gerekir.', 'Emsal yalnız taban alanını sınırlar, toplam alanı değil.', 'Emsal yüksekliği gösterir; kat sayısını sınırlar.', 'Emsal otopark sayısıdır.'] : ['Emsali aşıyorum; kat ya da blok küçültüp ' + tr((ks - kaks) * Aa, 0) + ' m² azaltmam gerekir, yoksa ruhsat alamam.', 'İzin verilenin altında kaldım.', 'Emsal yalnız taban alanını sınırlar.', 'Emsal yüksekliği gösterir.', 'Emsal otopark sayısıdır.'], 0, 'Emsal (KAKS) = toplam inşaat alanı ÷ arsa alanı. İzin verilen değer aşılamaz.'])
  ];
  g.innerHTML = basl(p, i) + '<div class="st-iki"><div>' + pafta(p) + '<div class="at-row"><button type="button" class="at-btn ince" data-svg>Paftayı SVG olarak indir</button></div></div><div class="st-yanp"><svg viewBox="-80 -330 300 345" style="width:100%;max-height:170px" aria-hidden="true"><g class="lxk talk">' + A.kisi({ x: 0, y: 0, cins: 'E', ten: '#E2B48C', sac: '#A8A8A8', gozluk: true, kiyafet: '#3A3A3A', kol: 'isaret', olcek: .9 }) + '</g><g class="lxk">' + A.kisi({ x: 140, y: 0, cins: 'K', ten: '#EBC29E', sac: '#3A2A22', sacTip: 'topuz', gozluk: true, kiyafet: '#2E4A6B', flip: true, olcek: .9 }) + '</g></svg>' + S.map(soruKutu).join('') + '<button type="button" class="at-btn pri" data-kontrol>Savunmayı bitir</button></div></div><div class="st-sonuc" hidden></div>';
  soruBagla(g, S, cev);
  $('[data-svg]', g).onclick = function () { var b = new Blob([pafta(p).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')], { type: 'image/svg+xml' }), u = URL.createObjectURL(b), l = document.createElement('a'); l.href = u; l.download = p.ad.replace(/\s+/g, '-') + '-pafta.svg'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 2000); };
  $('[data-kontrol]', g).onclick = function () {
    if (Object.keys(cev).length < S.length) { A.toast('Jürinin bütün sorularını cevapla.'); return; }
    this.disabled = true; var d = soruGoster(g, S, cev), puan = d / S.length * 100, ilk = !p.bitti;
    evKaydet(p, 'juri', { d: d }, puan); p.bitti = true; kaydet();
    var o = ort(p); A.damga(o >= 60 ? 'Onaylandı' : 'Revizyon');
    if (ilk) A.toast('Proje tamamlandı · ortalama %' + o);
    sonuc(g, p, i, Math.round(puan), [[d >= 3, 'Jüri sorularından ' + d + ' / ' + S.length + ' doğru'], [o >= 60, 'Proje ortalaması %' + o + (o >= 60 ? ': proje onaylandı' : ': revizyonla yeniden sun')], [true, 'Proje portföyüne eklendi. Yeni bir proje açıp başka bir tipte dene.']]);
  };
};

/* ---------------- proje panosu ---------------- */
var kunye = function (p) {
  var a = p.arsa, I = p.imar, T = TIP[p.tip];
  return '<div class="st-kunye"><span class="k">' + X(T.ad) + ' · ' + ZOR[zr(p)].ad + ' seviye</span><h3>' + X(p.ad) + '</h3><dl><dt>Şehir</dt><dd>' + X(p.sehir) + ' · ' + X(IKLIM[p.iklim].ad) + ' iklim</dd><dt>Arsa</dt><dd>' + tr(a.G, 1) + ' × ' + tr(a.D, 1) + ' m = ' + tr(a.G * a.D, 0) + ' m²</dd><dt>Yol</dt><dd>' + YON[a.yol] + (a.yol2 ? ' ve ' + YON[a.yol2] + ' (köşe parsel)' : ' cephesi') + ' · manzara ' + YON[a.manzara] + '</dd>' + (a.agac ? '<dt>Koruma</dt><dd>tescilli çınar, taç Ø' + tr(a.agac.r * 2, 1) + ' m: taca yapı giremez</dd>' : '') + (I.tarihi ? '<dt>Doku</dt><dd>tarihi doku, düşük Hmax</dd>' : '') + '<dt>Eğim</dt><dd>%' + a.egim + '</dd><dt>İmar</dt><dd>TAKS ' + tr(I.taks) + ' · KAKS ' + tr(I.kaks) + ' · Hmax ' + tr(I.hmax, 1) + ' m</dd><dt>Program</dt><dd>net ' + netAlan(p) + ' m² · brüt ≈ ' + brutAlan(p) + ' m²</dd></dl>' +
    '<p class="st-hik">' + X(T.hik) + '</p><details><summary>Alan programı (' + p.prog.length + ' mekân)</summary><table class="st-prog"><tbody>' + p.prog.map(function (x) { return '<tr><td><i style="background:' + ZON[x.z][0] + '"></i>' + X(x.ad) + (x.f.indexOf('g') >= 0 ? ' ☀' : '') + (x.f.indexOf('n') >= 0 ? ' ◐' : '') + (x.f.indexOf('i') >= 0 ? ' 💧' : '') + '</td><td>' + x.m + ' m²</td></tr>'; }).join('') + '</tbody></table><p class="at-not">☀ güneş ister · ◐ kuzey ışığı ister · 💧 ıslak hacim</p></details></div>';
};
var pano = function (p) {
  var g = A.simAc(p.ad, TIP[p.tip].ad + ' · ' + p.sehir, '#16325C'), n = tamam(p), simdi = EV.findIndex(function (e) { return !p.ev[e.id]; });
  A.puanYaz(n + '/9');
  g.innerHTML = '<div class="st-p"><aside class="st-yan">' + kunye(p) + '<ol class="st-ev">' + EV.map(function (e, j) { var v = p.ev[e.id], ac2 = acik(p, j); return '<li><button type="button" data-ev="' + j + '" class="' + (v ? 'ok' : j === simdi ? 'simdi' : '') + '"' + (ac2 ? '' : ' disabled') + '><i>' + (v ? '✓' : j + 1) + '</i><span><b>' + X(e.ad) + '</b><small>' + X(e.alt) + '</small></span><em>' + (v ? '%' + v.p : ac2 ? '' : '🔒') + '</em></button></li>'; }).join('') + '</ol><div class="at-row"><button type="button" class="at-btn ince" data-sil>Projeyi sil</button></div></aside>' +
    '<section class="st-sah"><div class="st-sah-a"><div><span class="k">şantiye · evre ' + n + ' / 9</span><b>' + (p.bitti ? 'Yapı tamamlandı' : simdi >= 0 ? 'Sıradaki: ' + X(EV[simdi].ad) : '') + '</b></div>' + U.halka(n / 9, 64, '#16325C', n + '/9') + '</div><div class="s3-kap" data-s3>' + yapi(p, { w: 640, h: 500 }) + '</div><div class="s3-bar" hidden><label><button type="button" class="at-btn ince" data-gun aria-label="Günü oynat">▶</button><input type="range" min="4" max="23" step="0.25" value="15" data-saat aria-label="Günün saati"></label><output data-gs></output><select data-ay aria-label="Ay">' + AY.map(function (t, j) { return '<option value="' + (j + 1) + '"' + (j === 5 ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select>' + (n ? '<button type="button" class="at-btn ince" data-oyn>↻ Yapımı izle</button>' : '') + '</div><div class="st-evre-et">' + ['arsa', 'eskiz', 'hacim', 'şema', 'plan', 'iskelet', 'cephe', 'imar', 'ruhsat'].map(function (t, j) { return '<span class="' + (p.ev[EV[j].id] ? 'on' : '') + '">' + t + '</span>'; }).join('') + '</div>' + (simdi >= 0 ? '<div class="at-row"><button type="button" class="at-btn pri" data-ev="' + simdi + '">' + X(EV[simdi].ad) + ' evresine başla →</button></div>' : '<div class="at-row"><button type="button" class="at-btn pri" data-ev="8">Paftaya bak</button><button type="button" class="at-btn" data-yeni>Yeni proje aç</button></div>') + '</section></div>';
  $$('[data-ev]', g).forEach(function (b) { b.onclick = function () { evreAc(p, +b.getAttribute('data-ev')); }; });
  $('[data-sil]', g).onclick = function () { A.modal('<span class="k">dikkat</span><h2>Proje silinsin mi?</h2><p>"' + X(p.ad) + '" ve bütün evreleri bu cihazdan kalıcı olarak silinir. Geri alınamaz.</p><div class="at-row"><button type="button" class="at-btn pri" data-evet>Evet, sil</button><button type="button" class="at-btn" data-kapat>Vazgeç</button></div>'); var m = document.querySelector('.at-modal [data-evet]'); if (m) m.onclick = function () { K.st.splice(K.st.indexOf(p), 1); kaydet(); document.querySelector('.at-modal').remove(); A.simKapat(); }; };
  var y = $('[data-yeni]', g); if (y) y.onclick = function () { A.simKapat(); setTimeout(yeniModal, 50); };
  /* 3B maket + gün ve gece */
  var bar = $('.s3-bar', g), sa = $('[data-saat]', g), gb = $('[data-gun]', g), oyn = false, api = null;
  var yaz = function () { var o = api.oku(), s = Math.floor(o.saat), dk = Math.round((o.saat - s) * 60); if (dk === 60) { s++; dk = 0; } sa.value = o.saat; $('[data-gs]', g).textContent = (s < 10 ? '0' : '') + s + ':' + (dk < 10 ? '0' : '') + dk + (o.gun.yukseklik > 0 ? ' · güneş ' + Math.round(o.gun.yukseklik) + '°' : ' · güneş battı'); };
  var dur = function () { oyn = false; if (api) api.gunOyna(false); gb.textContent = '▶'; };
  maket($('[data-s3]', g), p, { degis: function () { yaz(); }, basla: function (e) { var i = EV.map(function (x) { return x.id; }).indexOf(e); $$('.st-evre-et span', g).forEach(function (s, j) { s.classList.toggle('on', j <= i); }); }, filmBitti: function () { $$('.st-evre-et span', g).forEach(function (s, j) { s.classList.toggle('on', !!p.ev[EV[j].id]); }); } }, function (a) {
    api = a; bar.hidden = false; yaz();
    sa.oninput = function () { dur(); api.zaman(+sa.value); yaz(); };
    $('[data-ay]', g).onchange = function () { api.zaman(null, +this.value); yaz(); };
    gb.onclick = function () { if (oyn) { dur(); return; } oyn = true; gb.textContent = '❚❚'; api.gunOyna(true); };
    var ob = $('[data-oyn]', g); if (ob) ob.onclick = function () { dur(); api.oynat(EV.map(function (e) { return e.id; }).filter(function (id) { return p.ev[id]; })); };
  });
};
var evreAc = function (p, i) {
  if (!acik(p, i)) { A.toast('Önce "' + EV[i - 1].ad + '" evresini bitir.'); return; }
  var g = A.simAc('Evre ' + (i + 1) + ' · ' + EV[i].ad, p.ad, ['#16325C', '#C8573A', '#2E5E78', '#7A4A7A', '#4E7A4A', '#5A6B7E', '#8A6A3E', '#2E8A5A', '#16325C'][i]);
  A.puanYaz(p.ev[EV[i].id] ? '%' + p.ev[EV[i].id].p : '');
  EVF[EV[i].id](g, p, i);
  $$('[data-pano]', g).forEach(function (b) { b.onclick = function () { pano(p); }; });
};
A.studyoAc = function (id) { var p = K.st.filter(function (x) { return x.id === id; })[0]; if (p) pano(p); };

/* ---------------- yeni proje modalı ---------------- */
var yeniModal = function () {
  var tip = null, zorluk = 'orta';
  var grup = function (z) { return '<h4 style="margin:14px 0 4px;color:' + ZOR[z].renk + '">' + ZOR[z].ad + ' projeler <small style="font:500 12px var(--bas);color:var(--muted)">· ' + ZOR[z].not + '</small></h4><div class="st-tip">' + Object.keys(TIP).filter(function (k) { return TIP[k].sv === z; }).map(function (k) { return '<button type="button" data-tp="' + k + '" data-sv="' + z + '" aria-pressed="false"><b>' + X(TIP[k].ad) + '</b><small>' + X(TIP[k].ozet) + '</small></button>'; }).join('') + '</div>'; };
  var w = A.modal('<span class="k">yeni proje · ' + Object.keys(TIP).length + ' yapı tipi</span><h2>Ne tasarlayacaksın?</h2><p class="at-not">Her projede şehir, iklim, arsa, imar durumu ve alan programı yeniden üretilir. Tip seçince önerilen zorluk gelir; istersen değiştir.</p><div class="st-kat" style="margin-top:10px">' + ['kolay', 'orta', 'zor'].map(function (z) { return '<button type="button" data-zr="' + z + '" aria-pressed="' + (z === zorluk) + '" style="border-color:' + ZOR[z].renk + '">' + ZOR[z].ad + '</button>'; }).join('') + '<button type="button" data-tp="" aria-pressed="true">🎲 Sürpriz tip</button></div><p class="at-not" data-zn>' + ZOR.orta.not + '</p>' + ['kolay', 'orta', 'zor'].map(grup).join('') + '<div class="at-row" style="position:sticky;bottom:-26px;background:var(--kart);padding:10px 0"><button type="button" class="at-btn pri" data-olustur>Projeyi başlat →</button></div>');
  w.querySelector('.at-mk').style.width = 'min(820px,100%)';
  var zSec = function (z) { zorluk = z; $$('[data-zr]', w).forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-zr') === z); }); $('[data-zn]', w).textContent = ZOR[z].not; };
  $$('[data-tp]', w).forEach(function (b) { b.onclick = function () { tip = b.getAttribute('data-tp') || null; $$('[data-tp]', w).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); if (b.getAttribute('data-sv')) zSec(b.getAttribute('data-sv')); }; });
  $$('[data-zr]', w).forEach(function (b) { b.onclick = function () { zSec(b.getAttribute('data-zr')); }; });
  $('[data-olustur]', w).onclick = function () { var p = yeniProje(tip, zorluk); K.st.unshift(p); kaydet(); w.remove(); A.damga('Yeni proje'); pano(p); };
};

/* portföy kartları: maket görseli arka planda sırayla çekilir (bellekte; proje değişince yenilenir) */
var RES = {}, resA = function (p) { return p.id + ':' + p.son + ':' + (p.bitti ? 1 : 0); };
var kartResim = function (I, L) {
  var is_ = L.filter(function (p) { return !RES[resA(p)]; }).slice(0, 24); if (!is_.length || !gl2()) return;
  u3().then(function (m) { if (!m) return; var adim = function () { if (!I.isConnected || !is_.length) return; var p = is_.shift(), u = null; try { u = m.resim(p, 360, 220, { kh: khOf(p) }); } catch (e) { return; } if (!u) return; RES[resA(p)] = u; var k = $('[data-im="' + p.id + '"]', I), s = k && $('.st-yapi', k); if (s) { var r = new Image(); r.alt = ''; r.src = u; s.replaceWith(r); } setTimeout(adim, 30); }; adim(); });
};

/* ---------------- ekran: proje stüdyosu (portföy) + kariyer yolu ---------------- */
var kEski = A.EKRAN.kampanya;
A.EKRAN.kampanya = function (M, arg) {
  var L = K.st, bit = L.filter(function (p) { return p.bitti; }), ortN = bit.length ? Math.round(bit.reduce(function (s, p) { return s + ort(p); }, 0) / bit.length) : 0, sek = arg === 'kariyer' ? 'kariyer' : 'proje';
  M.innerHTML = '<div class="at-sayfa">' + U.hero('studyo', { k: 'çatı terası · proje stüdyosu', h1: 'Eskizden <em>yapıya</em>.', p: 'Her proje kendi arsası, iklimi, imar durumu ve programıyla doğar; dokuz evrede yapıya dönüşür. İstediğin kadar proje aç: her biri portföyünde büyüyen bir yapı.', stat: [[L.length, 'proje'], [bit.length, 'tamamlanan'], [bit.length ? '%' + ortN : '–', 'ortalama']], btn: '<button type="button" class="at-btn pri" data-yeni>+ Yeni proje başlat</button>' + (L.length ? '<button type="button" class="at-btn" data-devam>Son projeye devam</button>' : '') }) +
    '<nav class="ax-sek" role="tablist"><button type="button" role="tab" data-sk="proje" aria-selected="' + (sek === 'proje') + '">Projelerim</button><button type="button" role="tab" data-sk="kariyer" aria-selected="' + (sek === 'kariyer') + '">Kariyer yolu</button></nav><div class="st-ic"></div></div>';
  var I = $('.st-ic', M);
  if (sek === 'kariyer' && A.kariyerEkran) { var d0 = document.createElement('div'); I.appendChild(d0); A.kariyerEkran(d0, kEski); }
  else if (sek === 'kariyer') { var d = document.createElement('div'); I.appendChild(d); kEski(d); var h = $('.at-bas', d); if (h) h.querySelector('h1').textContent = 'Kariyer yolu'; }
  else {
    var srt = L.slice().sort(function (a, b) { return b.son - a.son; });
    I.innerHTML = '<div class="st-pf"><button type="button" class="st-kart yeni" data-yeni><i>+</i><b>Yeni proje</b><small>' + Object.keys(TIP).length + ' yapı tipi · kolay, orta, zor · sınırsız brief</small></button>' + srt.map(function (p) { var n = tamam(p), s = EV.findIndex(function (e) { return !p.ev[e.id]; }); return '<button type="button" class="st-kart" data-pr="' + p.id + '"><div class="im" data-im="' + p.id + '">' + (RES[resA(p)] ? '<img alt="" src="' + RES[resA(p)] + '">' : yapi(p, { w: 360, h: 220 })) + U.halka(n / 9, 54, p.bitti ? '#2E8A5A' : '#16325C', p.bitti ? '%' + ort(p) : n + '/9') + '</div><div class="bi"><em><span style="display:inline-block;padding:1px 7px;margin-right:6px;border-radius:999px;color:#fff;background:' + ZOR[zr(p)].renk + '">' + ZOR[zr(p)].ad + '</span>' + X(TIP[p.tip].ad) + ' · ' + X(p.sehir) + '</em><b>' + X(p.ad) + '</b><small>' + (p.bitti ? 'tamamlandı · ' + (ort(p) >= 60 ? 'onaylandı' : 'revizyon') : 'sıradaki: ' + X(EV[s].ad)) + '</small></div></button>'; }).join('') + '</div>' +
      (L.length ? '' : '<p class="at-not" style="text-align:center;margin-top:18px">İlk projeni başlat. Arsanı okuyacak, eskizini çizecek, kütleni kuracaksın; yapı her evrede gözünün önünde büyüyecek.</p>');
    $$('[data-pr]', I).forEach(function (b) { b.onclick = function () { A.studyoAc(b.getAttribute('data-pr')); }; });
    kartResim(I, srt);
  }
  $$('[data-yeni]', M).forEach(function (b) { b.onclick = yeniModal; });
  var dv = $('[data-devam]', M); if (dv) dv.onclick = function () { var p = L.slice().sort(function (a, b) { return b.son - a.son; })[0]; pano(p); };
  $$('[data-sk]', M).forEach(function (b) { b.onclick = function () { A.EKRAN.kampanya(M, b.getAttribute('data-sk')); }; });
};
})();
