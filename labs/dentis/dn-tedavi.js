/* ==========================================================================
   ACADEX DENTİS LAB · 3B tedavi ve Klinik günü (labs/dentis/dn-tedavi.js), 04.12.2026
   #!tedavi            Klinik günü: hastalar sırayla gelir; her hasta bir tedavi (dolgu, kanal, çekim)
   #!tedavi/serbest    Serbest pratik: tedaviyi ve dişi seç
   Tedaviler gerçek 3B'de yapılır (dn-3d.js): dolgu ve kanal voksel diş üzerinde (dn-voksel.js), çekim fantom kafada.
   Puan ölçümden gelir: kalan çürük, sağlam doku kaybı, pulpa açılması, tabaka kalınlığı, apeks taşması, kök kırığı,
   hasta konforu ve süre. Asistan seviyesinde her hastadan önce tepsi hazırlanır.
   İlerleme: tedavi.<işlem>-<diş> (en iyi puan), Klinik günü acadex.dentis.gun = { gun, yildiz: { 'g-i': n } }
   ========================================================================== */
(function () {
  'use strict';
  var DN = window.DN, C = DN.core, V = C.V, X = C.X;
  var el = null, kip = 'gun', viewer = null, P = null, saat = null, gerceksiz = false;

  var AD = ['Elif', 'Mert', 'Zeynep', 'Can', 'Defne', 'Emir', 'Ece', 'Kerem', 'Ada', 'Yusuf', 'Nehir', 'Arda', 'Duru', 'Baran', 'Selin', 'Efe'];
  var ISLEM = {
    dolgu: { ad: 'Kompozit dolgu', ik: '🦷', tepsi: 'kompozit', d: 'Çürüğü temizle, sağlam dokuyu koru, katman katman doldur, ışıkla sertleştir, cilala.' },
    kanal: { ad: 'Kök kanal tedavisi', ik: '🪥', tepsi: 'kanal', d: 'Giriş kavitesini aç, kanalları eğeyle şekillendir ve yıka, gütaperkayla doldur, kaviteyi kapat.' },
    cekim: { ad: 'Diş çekimi', ik: '🩺', tepsi: 'cekim', d: 'Doğru anestezi, diş etini ayır, elevatörle gevşet, doğru davyeyle çıkar, sokete tampon koy.' }
  };
  /* Klinik günleri: zorluk kademeli; 5. günden sonra karışık */
  var GUN = [
    [{ p: 'dolgu', fdi: 46, curuk: 'okluzal', derin: 0.35, sikayet: 'Tatlı yiyince sağ alt dişimde hafif sızı.' }],
    [{ p: 'dolgu', fdi: 36, curuk: 'okluzal-distal', derin: 0.6, sikayet: 'Soğuk su içince sol alt dişim sızlıyor, hemen geçiyor.' }, { p: 'cekim', fdi: 46, sikayet: 'Dişim kırıldı, dolgu yapılamayacağını söylediler; çekim için geldim.' }],
    [{ p: 'kanal', fdi: 46, curuk: 'okluzal', derin: 0.95, pulpaya: true, sikayet: 'Geceleri zonklayan ağrıdan uyuyamıyorum.' }, { p: 'dolgu', fdi: 36, curuk: 'okluzal', derin: 0.75, sikayet: 'Dişimde siyah bir delik var, yemek takılıyor.' }],
    [{ p: 'cekim', fdi: 36, sikayet: 'Kanal tedavili dişim kırıldı, kurtarılamıyor.' }, { p: 'kanal', fdi: 36, curuk: 'okluzal-distal', derin: 0.95, pulpaya: true, sikayet: 'Sıcak çay içince ağrı başlıyor ve uzun sürüyor.' }],
    [{ p: 'dolgu', fdi: 46, curuk: 'okluzal-distal', derin: 0.8, sikayet: 'Diş ipi takılıp yırtılıyor.' }, { p: 'kanal', fdi: 46, curuk: 'okluzal', derin: 1, pulpaya: true, sikayet: 'Dişim kendiliğinden ağrıyor.' }, { p: 'cekim', fdi: 36, sikayet: 'İleri diş eti hastalığı nedeniyle çekim kararı verildi.' }]
  ];
  var gunVeri = function () { return C.ls.get('gun', { gun: 0, yildiz: {} }); };
  var gunHasta = function (g) {
    if (g < GUN.length) return GUN[g];
    var rnd = function (n) { return Math.floor(((g * 9301 + n * 49297) % 233280) / 233280 * 3); };
    return [0, 1, 2].map(function (n) { var p = ['dolgu', 'kanal', 'cekim'][rnd(n)], fdi = rnd(n + 7) % 2 ? 36 : 46; return { p: p, fdi: fdi, curuk: p === 'cekim' ? null : (rnd(n + 3) ? 'okluzal-distal' : 'okluzal'), derin: p === 'kanal' ? 1 : 0.45 + rnd(n + 5) * 0.15, pulpaya: p === 'kanal', sikayet: p === 'kanal' ? 'Uzun süren, gece artan ağrı.' : p === 'cekim' ? 'Tedavisi mümkün olmayan diş.' : 'Soğuk ve tatlıyla kısa süren sızı.' }; });
  };

  var CSS = '' +
    '.tv-ust{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px}.tv-ust .k{margin:0}' +
    '.tv-g{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(320px,1fr);gap:16px;align-items:start}@media(max-width:1000px){.tv-g{grid-template-columns:1fr}}' +
    '.tv-sahne{position:relative;height:min(68vh,640px);min-height:420px;border-radius:22px;overflow:hidden;border:2px solid var(--ink);background:radial-gradient(ellipse at 50% 30%,#F7FBFA,#D9ECE8 70%,#C4DDD8);box-shadow:0 22px 40px -28px rgba(13,24,56,.8)}' +
    '.tv-sahne .tv-yuk{position:absolute;inset:0;display:grid;place-items:center;text-align:center;color:var(--ink2);font-weight:600}' +
    '.tv-hud{position:absolute;left:12px;top:12px;display:flex;flex-direction:column;gap:8px;pointer-events:none}' +
    '.tv-olcu{min-width:190px;padding:9px 11px;border-radius:14px;background:rgba(255,255,255,.88);backdrop-filter:blur(6px);border:1.5px solid var(--line-2);font-size:12.5px;font-weight:600}' +
    '.tv-olcu .r{display:flex;justify-content:space-between;gap:10px;margin:2px 0}.tv-olcu .r b{font-family:"JetBrains Mono",monospace}' +
    '.tv-cubuk{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);display:flex;gap:6px;padding:6px;border-radius:16px;background:rgba(13,24,56,.86);backdrop-filter:blur(6px);flex-wrap:wrap;justify-content:center;max-width:calc(100% - 24px)}' +
    '.tv-cubuk button{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:72px;padding:7px 8px;border-radius:12px;border:1.5px solid transparent;background:transparent;color:#E5ECF5;font-size:11.5px;font-weight:700}' +
    '.tv-cubuk button span{font-size:19px;line-height:1}.tv-cubuk button[aria-pressed="true"]{background:#7FF0C8;color:#0D1838}.tv-cubuk button:disabled{opacity:.35}' +
    '.tv-sag{position:absolute;right:12px;top:12px;display:flex;gap:6px}.tv-sag button{padding:6px 10px;border-radius:10px;border:1.5px solid var(--line-2);background:rgba(255,255,255,.9);font-size:12px;font-weight:700}.tv-sag button[aria-pressed="true"]{background:var(--ink);color:#fff}' +
    '.tv-konfor{position:absolute;right:12px;top:54px;width:138px;padding:8px 10px;border-radius:14px;background:rgba(255,255,255,.9);border:1.5px solid var(--line-2);font-size:12px;font-weight:700;text-align:center}' +
    '.tv-konfor .yuz{font-size:30px;line-height:1.1;transition:transform .3s var(--spring)}.tv-konfor.ac .yuz{transform:scale(1.25) rotate(-6deg)}' +
    '.tv-bar{height:8px;border-radius:999px;background:#E6EEEC;overflow:hidden;margin-top:4px}.tv-bar i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#E05A4E,#E8B04A 45%,#23895A);transition:width .3s}' +
    '.tv-adim{display:grid;gap:6px;margin:10px 0}.tv-adim div{display:flex;gap:9px;align-items:center;padding:8px 10px;border-radius:12px;border:1.5px solid var(--line);font-size:13.5px;font-weight:600;background:#fff}' +
    '.tv-adim div b{flex:none;display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:var(--line);font-family:"JetBrains Mono",monospace;font-size:11.5px}' +
    '.tv-adim div.on{border-color:var(--ink);box-shadow:3px 3px 0 var(--ink)}.tv-adim div.on b{background:var(--teal);color:#fff}.tv-adim div.ok b{background:var(--ok);color:#fff}.tv-adim div.ok{color:var(--muted)}' +
    '.tv-is{padding:12px 14px;border-radius:16px;background:var(--teal-s);border:1.5px solid var(--teal);font-size:14px;line-height:1.5}' +
    '.tv-is .btn{margin-top:8px}' +
    '.tv-kuyruk{display:flex;gap:8px;flex-wrap:wrap}.tv-kuyruk span{display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:999px;border:1.5px solid var(--line-2);background:#fff;font-size:12.5px;font-weight:700}.tv-kuyruk span.on{border-color:var(--ink);background:var(--ink);color:#fff}.tv-kuyruk span.ok{border-color:var(--ok);color:var(--ok)}' +
    '.tv-secim{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}.tv-secim button{text-align:left;padding:14px;border-radius:16px;border:1.5px solid var(--line-2);background:#fff;display:flex;flex-direction:column;gap:6px;transition:transform .2s var(--spring)}.tv-secim button:hover{transform:translateY(-3px);border-color:var(--ink);box-shadow:4px 4px 0 var(--ink)}' +
    '.tv-secim b{font-size:16px}.tv-secim small{color:var(--muted)}.tv-ilerle{height:10px;border-radius:999px;background:#E6EEEC;overflow:hidden}.tv-ilerle i{display:block;height:100%;background:var(--teal);transition:width .15s linear}' +
    '@media(max-width:640px){.tv-olcu{min-width:0;font-size:11px;padding:6px 8px}.tv-sag button{padding:5px 7px;font-size:11px}.tv-konfor{width:96px;font-size:10.5px;top:48px;padding:6px}.tv-konfor .yuz{font-size:22px}.tv-cubuk button{min-width:56px;font-size:10.5px;padding:6px}.tv-sahne{height:62vh;min-height:360px}}' +
    '.tv-yildiz{font-size:34px;letter-spacing:4px}.tv-yildiz i{font-style:normal;display:inline-block;animation:tv-y .5s var(--spring) both}@keyframes tv-y{from{transform:scale(0) rotate(-90deg)}}';

  /* ---------- işlem tanımları: adımlar ---------- */
  var ADIM = {
    dolgu: [['anestezi', 'Anestezi kararı'], ['izolasyon', 'İzolasyon (lastik örtü)'], ['kavite', 'Çürüğü temizle'], ['adeziv', 'Asit, yıkama, bond'], ['kompozit', 'Katman katman doldur + ışık'], ['cila', 'Bitir ve cilala']],
    kanal: [['anestezi', 'Anestezi'], ['izolasyon', 'İzolasyon'], ['giris', 'Giriş kavitesi (pulpa odasının tavanı)'], ['ege', 'Kanalları şekillendir ve yıka'], ['dolum', 'Kurut ve gütaperkayla doldur'], ['kapat', 'Kaviteyi kapat']],
    cekim: [['anestezi', 'Doğru anestezi noktası'], ['ayir', 'Diş etini ayır'], ['elevator', 'Elevatörle gevşet'], ['davye', 'Doğru davye ve sallama'], ['cikar', 'Çıkar ve soketi kontrol et'], ['tampon', 'Tampon ve öneri']]
  };

  var olcuHTML = function () {
    if (!P || P.p === 'cekim') return P && P.p === 'cekim' ? '<div class="tv-olcu"><div class="r">Gevşeme <b>%' + Math.round(P.gev || 0) + '</b></div><div class="tv-bar"><i style="width:' + (P.gev || 0) + '%"></i></div><div class="r" style="margin-top:6px">Kırık riski <b>%' + Math.round(P.risk || 0) + '</b></div><div class="tv-bar"><i style="width:' + (P.risk || 0) + '%;background:#E05A4E"></i></div></div>' : '';
    var m = DNVOX.olc(P.D);
    P.son = m;
    return '<div class="tv-olcu"><div class="r">Kalan çürük <b>%' + Math.round(m.curukKalan * 100) + '</b></div><div class="r">Sağlam doku kaybı <b>' + Math.round(m.saglamGiden * Math.pow(P.D.h, 3)) + ' mm³</b></div>' + (m.pulpa ? '<div class="r" style="color:var(--bad)">Pulpa açıldı <b>!</b></div>' : '') +
      (m.kompozit ? '<div class="r">Kompozit <b>' + Math.round(m.kompozit * Math.pow(P.D.h, 3)) + ' mm³</b></div><div class="r">Sertleşmemiş <b>' + m.sertlesmemis + '</b></div>' : '') + (P.p === 'kanal' && P.adim >= 2 ? '<div class="r">Pulpa tavanı açık <b>%' + Math.round(DNVOX.tavanAcik(P.D) * 100) + '</b></div>' : '') + '</div>';
  };
  var konforHTML = function () { var k = P ? Math.max(0, Math.round(P.konfor)) : 100, y = k > 75 ? '🙂' : k > 50 ? '😐' : k > 25 ? '😣' : '😫'; return '<div class="yuz">' + y + '</div>Hasta konforu<div class="tv-bar"><i style="width:' + k + '%"></i></div>'; };
  var hud = function () { if (!el) return; var o = el.querySelector('[data-tv-olcu]'); if (o) o.innerHTML = olcuHTML(); var k = el.querySelector('[data-tv-konfor]'); if (k) k.innerHTML = konforHTML(); };
  var ac = function (n, neden) { if (!P) return; P.konfor = Math.max(0, P.konfor - n); if (neden) P.not.push(neden); var k = el.querySelector('[data-tv-konfor]'); if (k) { k.classList.add('ac'); setTimeout(function () { k.classList.remove('ac'); }, 400); } };

  /* ---------- sahne yönetimi ---------- */
  var sahneYok = function () { if (viewer) { try { viewer.yok(); } catch (e) { } viewer = null; } if (saat) { clearInterval(saat); saat = null; } };
  var sahneKur = function () {
    var kap = el.querySelector('[data-tv-sahne]'); if (!kap) return;
    if (!DN.webgl()) { kap.querySelector('.tv-yuk').innerHTML = 'Bu cihazda 3B (WebGL) açılamadı.<br>Tarayıcının donanım hızlandırmasını açıp yeniden dene.'; gerceksiz = true; return; }
    DN.uc().then(function (D3) {
      if (!P || !el.contains(kap)) return;
      kap.querySelector('.tv-yuk').remove();
      if (P.p === 'cekim') {
        viewer = D3.cekim(kap, { fdi: P.fdi });
      } else {
        P.D = DNVOX.disKur(window.AXDENTIS_AGIZ.parca.filter(function (x) { return x.fdi === 36; })[0], { curuk: P.curuk, derin: P.derin, pulpaya: P.pulpaya, ayna: P.fdi === 46 });
        viewer = D3.tedavi(kap, { dis: P.D, fdi: P.fdi, ayna: P.fdi === 46, onKes: onKes, onEkle: function () { hudSoon(); }, onIsik: onIsik, onAdeziv: onAdeziv });
      }
      boyaPanel(); hud();
      saat = setInterval(function () { if (!P || P.bitti) return; P.sure++; if (P.sure % 20 === 0) ac(2); hud(); isTazele(); }, 1000);
    }).catch(function (e) { kap.querySelector('.tv-yuk').innerHTML = '3B yüklenemedi: ' + X(e.message) + '<br><button type="button" class="btn s" data-tv-yeniden>Yeniden dene</button>'; });
  };
  /* adım metni (ilerle düğmesi) ölçüm değişince kendiliğinden güncellenir */
  var isSon = '', isT = 0;
  var isTazele = function () { if (!P || P.bitti || !el) return; var k = el.querySelector('.tv-is'); if (!k) return; if (P.p === 'kanal' && adimAd() === 'ege') return; var h = isMetni(); if (h !== isSon) { isSon = h; k.innerHTML = h; } };
  var hudT = 0; var hudSoon = function () { var t = Date.now(); if (t - hudT > 180) { hudT = t; hud(); } };

  /* freze olayları: konfor + kurallar */
  var onKes = function (c, arac, dt) {
    if (!P) return;
    if ((c[2] || c[3]) && !P.anestezi) ac(c[3] ? 12 : 3, c[3] ? 'Anestezisiz pulpaya ulaşıldı: şiddetli ağrı.' : null);
    if (c[3] && P.p === 'dolgu' && !P.pulpaUyari) { P.pulpaUyari = true; C.toast('Pulpa açıldı! Dolguda pulpayı korumak esastır; bu durumda hekim pulpa kuafajı ya da kanal tedavisi kararı verir.'); }
    if (P.p === 'dolgu' && P.adim === 3 && arac !== 'ekskavator' && c[1] && P.D && DNVOX.olc(P.D).curukKalan < 0.02) { P.fazla = (P.fazla || 0) + 1; }
    hudSoon(); var t2 = Date.now(); if (t2 - isT > 500) { isT = t2; isTazele(); }
  };
  var onIsik = function (dt, p) { if (!P) return; P.isikSure = (P.isikSure || 0) + dt; if (P.isikSure > 0.9) { P.isikSure = 0; var r = DNVOX.isikla(P.D, [p.x, p.y, p.z], 3.2); if (r.sertlesen) { viewer.yenile(); C.live(r.sertlesen + ' voksel sertleşti'); } if (r.kalin) C.toast('Tabaka çok kalın: 2 mm\'den derin kısım sertleşmedi. İnce katmanlarla çalış.'); hud(); boyaPanel(); } };
  var onAdeziv = function (dt) { if (!P || P.adim !== 3) return; P.adezivSure = (P.adezivSure || 0) + dt; var b = el.querySelector('[data-tv-ilerle]'); if (b) b.style.width = Math.min(100, P.adezivSure / 2.5 * 100) + '%'; if (P.adezivSure >= 2.5 && !P.adezivOk) { P.adezivOk = true; boyaPanel(); } };

  /* ---------- çekim jestleri: tuval üzerinde yatay sürükleme ---------- */
  var cekimJest = function () {
    var kap = el.querySelector('[data-tv-sahne]'); if (!kap || kap.__jest) return; kap.__jest = true;
    var son = null, basili = false;
    kap.addEventListener('pointerdown', function (e) { if (!P || (P.adim !== 2 && !(P.adim === 3 && P.davyeOk))) return; basili = true; son = [e.clientX, performance.now()]; if (viewer) viewer.S.controls.enabled = false; });
    window.addEventListener('pointerup', function () { basili = false; if (viewer && viewer.S) viewer.S.controls.enabled = true; if (viewer && P && P.p === 'cekim' && P.adim < 4) viewer.salla(0, (P.gev || 0) / 100); });
    kap.addEventListener('pointermove', function (e) {
      if (!basili || !P || !viewer) return;
      var t = performance.now(), dx = e.clientX - son[0], dtt = Math.max(1, t - son[1]), hiz = Math.abs(dx) / dtt;   /* px/ms */
      son = [e.clientX, t];
      var a = Math.max(-1, Math.min(1, (e.clientX - kap.getBoundingClientRect().left) / kap.clientWidth * 2 - 1));
      viewer.salla(a, (P.gev || 0) / 100);
      var hedefMax = P.adim === 2 ? 55 : 100;
      if (hiz > 1.6) { P.risk = Math.min(100, (P.risk || 0) + hiz * 2.2); if (P.risk >= 100 && !P.kirik) { P.kirik = true; viewer.kir(); P.not.push('Aşırı kuvvet: kök kırığı. Kalan kök için cerrahi çekim gerekir.'); C.toast('Çok hızlı ve sert! Kök kırıldı.'); } }
      else { P.gev = Math.min(hedefMax, (P.gev || 0) + Math.abs(dx) * 0.06); P.risk = Math.max(0, (P.risk || 0) - 0.05); }
      if (!P.anestezi) ac(0.4);
      hudSoon(); if (P.gev >= hedefMax && !P.gevOk) { P.gevOk = true; boyaPanel(); }
    });
  };

  /* ---------- adım paneli ---------- */
  var adimAd = function () { return ADIM[P.p][P.adim] && ADIM[P.p][P.adim][0]; };
  var ilerle = function () { P.adim++; P.gevOk = false; if (P.adim >= ADIM[P.p].length) { bitir(); return; } aracSec(null); boyaPanel(); hud(); };
  var aracSec = function (a) { P.arac = a; if (viewer && viewer.arac) viewer.arac(a); el.querySelectorAll('[data-tv-arac]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-tv-arac') === a)); }); };
  var araclar = function () {
    var A = { dolgu: { 2: ['aerator', 'mikromotor', 'ekskavator'], 3: ['adeziv'], 4: ['kompozit', 'isik'], 5: [] }, kanal: { 2: ['aerator', 'mikromotor'], 5: ['kompozit', 'isik'] } };
    var L = (A[P.p] || {})[P.adim] || [], AD2 = { aerator: ['⚡', 'Aeratör'], mikromotor: ['🌀', 'Mikromotor'], ekskavator: ['🥄', 'Ekskavatör'], adeziv: ['🖌️', 'Asit/bond'], kompozit: ['🧴', 'Kompozit'], isik: ['💡', 'Işık'] };
    return L.map(function (a) { return '<button type="button" data-tv-arac="' + a + '" aria-pressed="' + (P.arac === a) + '"><span>' + AD2[a][0] + '</span>' + AD2[a][1] + '</button>'; }).join('');
  };
  var isMetni = function () {
    var a = adimAd(), as = C.seviye() === 'as', m = P.son || (P.D ? DNVOX.olc(P.D) : null);
    if (P.p === 'cekim') {
      if (a === 'anestezi') return P.anestezi ? 'Anestezi yapıldı. Uyuşukluk için birkaç saniye bekle.' + (P.uyusuk ? '<br><button type="button" class="btn t s" data-tv-ileri>Devam →</button>' : '<div class="tv-ilerle" style="margin-top:8px"><i data-tv-uyus style="width:0%"></i></div>') : 'Sarı noktalardan <b>doğru enjeksiyon yerine</b> dokun. ' + (P.fdi > 30 ? 'Alt büyük azılarda yetişkinde kemik yoğun olduğundan blok anestezi gerekir.' : '');
      if (a === 'ayir') return 'Periotomla dişi saran diş eti ataşmanını ayır. Düğmeyi basılı tut.<div class="tv-ilerle" style="margin-top:8px"><i data-tv-ilerle style="width:' + (P.ayir || 0) + '%"></i></div><button type="button" class="btn t s" data-tv-bas="ayir">Basılı tut: ayır</button>';
      if (a === 'elevator') return 'Elevatörü dişle kemik arasına yerleştirdin. Tuvalde <b>sağa sola yavaşça</b> sürükleyerek gevşet. Hızlı ve sert hareket kökü kırar.' + (P.gevOk ? '<br><button type="button" class="btn t s" data-tv-ileri>Davyeye geç →</button>' : '');
      if (a === 'davye') return P.davyeOk ? 'Davye yerleşti. Bukkal-lingual yönde <b>kontrollü sallayarak</b> gevşetmeyi tamamla.' + (P.gevOk ? '<br><button type="button" class="btn t s" data-tv-ileri>Çıkarmaya geç →</button>' : '') :
        'Hangi davye? <div class="opts" style="margin-top:8px">' + [['altmolar', 'Alt molar davyesi (iki tarafta çatallı uç)'], ['ustmolar', 'Üst molar davyesi (tek tarafta çatal, S kıvrımı)'], ['kok', 'Kök davyesi (ince, düz uçlu)']].map(function (d, i) { return '<button type="button" class="opt" data-tv-davye="' + d[0] + '"><b>' + C.harf(i) + '</b>' + d[1] + '</button>'; }).join('') + '</div>';
      if (a === 'cikar') return P.cikti ? 'Diş çıktı. Sokete dokun: kök uçları tam mı, soket temiz mi?' : 'Dişi oklüzal yönde, sabit kuvvetle çıkar.<br><button type="button" class="btn t s" data-tv-cikar>Çıkar</button>';
      if (a === 'tampon') return P.tampon ? 'Hastaya ne söylersin?<div class="opts" style="margin-top:8px">' + [['a', 'İlk gün sık sık ağzını çalkala'], ['b', 'Gazlı bezi 30 dk ısır; ilk 24 saat sert çalkalama, pipet ve sigara yok'], ['c', 'Hemen sıcak yemek ye']].map(function (d, i) { return '<button type="button" class="opt" data-tv-oneri="' + d[0] + '"><b>' + C.harf(i) + '</b>' + d[1] + '</button>'; }).join('') + '</div>' : 'Soketin üstüne gazlı bez yerleştir.<br><button type="button" class="btn t s" data-tv-tampon>Gazlı bezi koy</button>';
    }
    if (a === 'anestezi') return P.p === 'kanal' ? 'Kanal tedavisinde pulpa canlıdır ve ağrılıdır: anestezi şart.<br><button type="button" class="btn t s" data-tv-anestezi="1">Lokal anestezi uygula</button>' :
      'Çürük ' + (P.derin > 0.5 ? 'dentinin derinine' : 'mine-dentin sınırına') + ' ulaşmış görünüyor. Karar?<br><button type="button" class="btn t s" data-tv-anestezi="1">Anestezi uygula</button> <button type="button" class="btn g s" data-tv-anestezi="0">Anestezisiz başla</button>';
    if (a === 'izolasyon') return 'Lastik örtü dişi tükürükten ve nemden korur; bağlanma bunun üzerine kurulur.' + (as ? ' Asistan örtüyü ve kroşeyi hazırlar.' : '') + '<br><button type="button" class="btn t s" data-tv-lastik>Lastik örtüyü tak</button>';
    if (a === 'kavite') return '<b>Aeratör</b> mineyi açar, <b>mikromotor</b> dentini ve çürüğü temizler, <b>ekskavatör</b> yalnız yumuşak çürüğü alır. Dişe basılı tutarak çalış; görünümü sağ tuş ya da iki parmakla döndür.' + (m && m.curukKalan <= 0.05 ? '<br><button type="button" class="btn t s" data-tv-ileri>Kavite hazır →</button>' : '') + '<br><label style="font-size:13px;font-weight:600"><input type="checkbox" data-tv-boya ' + (P.boya ? 'checked' : '') + '> Çürük boyası (kalan çürüğü pembe gösterir)</label>';
    if (a === 'adeziv') return 'Fırçayı kavitenin içinde gezdir: asit, yıkama-kurutma, bond. (Gerçekte asit mineye yaklaşık 15–30 sn; üreticinin talimatı esastır.)<div class="tv-ilerle" style="margin-top:8px"><i data-tv-ilerle style="width:' + Math.min(100, (P.adezivSure || 0) / 2.5 * 100) + '%"></i></div>' + (P.adezivOk ? '<button type="button" class="btn t s" data-tv-ileri>Doldurmaya geç →</button>' : '');
    if (a === 'kompozit') { var bos = m ? m.bosluk : 0; return 'Kompoziti <b>en fazla 2 mm</b>lik katmanlarla koy ve her katmanı <b>ışıkla</b> sertleştir. Kalan boşluk: <b>' + bos + '</b> voksel.' + (m && m.bosluk < 25 && !m.sertlesmemis ? '<br><button type="button" class="btn t s" data-tv-ileri>Dolgu tamam →</button>' : m && m.sertlesmemis ? '<br><small>Sertleşmemiş kompozit var: ışık tut.</small>' : ''); }
    if (a === 'cila') return 'Fazlalıkları al, artikülasyon kâğıdıyla kapanışı kontrol et ve cilala.<br><button type="button" class="btn t s" data-tv-cila>Cilala ve bitir</button>';
    if (a === 'giris') { var ta = DNVOX.tavanAcik(P.D); return 'Pulpa odasının <b>tavanını tamamen kaldır</b> ama yan duvarlardan gereksiz dentin alma. Röntgen görünümü kanalları gösterir.' + (ta >= 0.6 ? '<br><button type="button" class="btn t s" data-tv-ileri>Kanal ağızları göründü →</button>' : ''); }
    if (a === 'ege') {
      var K = P.D.kanallar, s = P.kanal || 0, k = K[s], L = P.egeL[s] || 0, kalan = k ? (k.boy - L) : 0;
      return 'Kanal seç, eğeyi ilerlet; apeks bulucuda <b>0,0–0,5 mm</b> kala dur. Her eğe sonrası <b>yıka</b>.' +
        '<div class="seg" style="margin:8px 0">' + K.map(function (q, i) { return '<button type="button" class="chip" data-tv-kanal="' + i + '" aria-pressed="' + (i === s) + '">' + (P.egeOk[i] ? '✓ ' : '') + 'Kanal ' + (i + 1) + '</button>'; }).join('') + '</div>' +
        '<div style="display:flex;align-items:center;gap:10px"><span class="mono" style="font-weight:700">#' + [15, 20, 25, 30][P.egeNo[s] || 0] + '</span><input type="range" min="0" max="' + Math.ceil((k ? k.boy : 5) * 10 + 15) + '" value="' + Math.round(L * 10) + '" data-tv-ege style="flex:1;accent-color:var(--teal)"><span class="mono" style="padding:4px 8px;border-radius:8px;background:#0D1838;color:' + (kalan < -0.2 ? '#FF8A8A' : kalan <= 0.5 ? '#7FF0C8' : '#F7C948') + '" data-tv-apeks>' + (kalan < 0 ? 'TAŞMA' : kalan.toFixed(1)) + '</span></div>' +
        '<div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><button type="button" class="btn g s" data-tv-yika>Yıka (NaOCl)</button><button type="button" class="btn g s" data-tv-egebuyut>Sonraki eğe boyu</button>' + (K.every(function (q, i) { return P.egeOk[i]; }) ? '<button type="button" class="btn t s" data-tv-ileri>Şekillendirme tamam →</button>' : '') + '</div>';
    }
    if (a === 'dolum') return 'Kanalları kâğıt konla kurut, sonra gütaperka ve patla doldur.<br><button type="button" class="btn g s" data-tv-kurut>' + (P.kuru ? '✓ Kurutuldu' : 'Kâğıt konla kurut') + '</button> <button type="button" class="btn t s" data-tv-guta' + (P.kuru ? '' : ' disabled') + '>Gütaperkayla doldur</button>';
    if (a === 'kapat') return 'Giriş kavitesini kompozitle doldur ve ışıkla sertleştir.' + (m && m.bosluk < 30 && !m.sertlesmemis ? '<br><button type="button" class="btn t s" data-tv-ileri>Tedaviyi bitir →</button>' : '');
    return '';
  };
  var boyaPanel = function () {
    var kp = el.querySelector('[data-tv-panel]'); if (!kp || !P) return;
    kp.innerHTML = '<div class="card"><span class="k">' + X(ISLEM[P.p].ad) + ' · diş ' + P.fdi + '</span><h3 style="margin:2px 0 4px">' + X(P.ad) + '</h3><p class="sub" style="margin:0">“' + X(P.sikayet) + '”</p>' +
      '<div class="tv-adim">' + ADIM[P.p].map(function (s, i) { return '<div class="' + (i === P.adim ? 'on' : i < P.adim ? 'ok' : '') + '"><b>' + (i < P.adim ? '✓' : i + 1) + '</b>' + X(s[1]) + '</div>'; }).join('') + '</div>' +
      '<div class="tv-is">' + isMetni() + '</div></div>';
    var cb = el.querySelector('[data-tv-cubuk]'); if (cb) { var h = araclar(); cb.innerHTML = h; cb.hidden = !h; }
    if (P.p === 'cekim') cekimJest();
  };

  /* ---------- bitir: puan ---------- */
  var bitir = function () {
    P.bitti = true; if (saat) { clearInterval(saat); saat = null; }
    var puan = 100, mad = [], m = P.D ? DNVOX.olc(P.D) : null;
    if (P.p === 'dolgu') {
      var ck = Math.round(m.curukKalan * 100), sg = m.saglamOran;
      puan -= ck * 3; mad.push([ck <= 5, 'Kalan çürük %' + ck]);
      var sk = sg > 3 ? 25 : sg > 1.8 ? 12 : 0; puan -= sk; mad.push([sk === 0, 'Sağlam doku koruma ' + (sk ? '(fazla kesim)' : '(iyi)')]);
      if (m.pulpa) { puan -= 30; mad.push([false, 'Pulpa açıldı']); }
      if (m.kalinTabaka) { puan -= 10; mad.push([false, '2 mm\'den kalın tabaka']); } else mad.push([true, 'Katmanlar ince ve sertleşti']);
      if (P.derin > 0.5 && !P.anestezi) { puan -= 10; mad.push([false, 'Derin çürükte anestezi yapılmadı']); }
    } else if (P.p === 'kanal') {
      var tas = m.tasma; if (tas > 0.2) { puan -= 25; mad.push([false, 'Apeks taşması ' + tas.toFixed(1) + ' mm']); } else mad.push([true, 'Çalışma boyu doğru']);
      var dol = P.doluluk || 0; puan -= Math.round((1 - dol) * 40); mad.push([dol > 0.85, 'Kanal doluluğu %' + Math.round(dol * 100)]);
      if (P.yikamaEksik) { puan -= P.yikamaEksik * 5; mad.push([false, P.yikamaEksik + ' kez yıkamadan eğe değiştirildi']); } else mad.push([true, 'Her eğe sonrası yıkama']);
      var sg2 = m.saglamOran; if (sg2 > 4) { puan -= 10; mad.push([false, 'Giriş kavitesi fazla geniş']); }
    } else {
      if (P.yanlisAnestezi) { puan -= 15 * P.yanlisAnestezi; mad.push([false, 'Yanlış anestezi noktası (' + P.yanlisAnestezi + ')']); } else mad.push([true, 'Doğru anestezi']);
      if (P.yanlisDavye) { puan -= 10; mad.push([false, 'Yanlış davye seçimi']); } else mad.push([true, 'Doğru davye']);
      if (P.kirik) { puan -= 35; mad.push([false, 'Kök kırığı']); } else mad.push([true, 'Kök bütün çıktı']);
      if (P.oneri !== 'b') { puan -= 10; mad.push([false, 'Çekim sonrası öneri']); } else mad.push([true, 'Doğru çekim sonrası öneri']);
    }
    var kpuan = Math.round((100 - P.konfor) * 0.25); puan -= kpuan; mad.push([P.konfor > 60, 'Hasta konforu %' + Math.round(P.konfor)]);
    puan = Math.max(0, Math.min(100, Math.round(puan)));
    var yildiz = puan >= 85 ? 3 : puan >= 65 ? 2 : puan >= 40 ? 1 : 0;
    C.kaydet('tedavi', P.p + '-' + P.fdi, puan);
    if (P.gunId) { var g = gunVeri(); g.yildiz[P.gunId] = Math.max(g.yildiz[P.gunId] || 0, yildiz); C.ls.set('gun', g); }
    P.puan = puan; P.yildiz = yildiz;
    var kp = el.querySelector('[data-tv-panel]');
    kp.innerHTML = '<div class="card"><div class="tv-yildiz">' + [0, 1, 2].map(function (i) { return '<i style="animation-delay:' + (i * 0.15) + 's;opacity:' + (i < yildiz ? 1 : 0.18) + '">⭐</i>'; }).join('') + '</div>' +
      C.karne(puan, ISLEM[P.p].ad + ' · diş ' + P.fdi, mad, P.not.length ? X(P.not.join(' ')) : 'Süre: ' + Math.floor(P.sure / 60) + ' dk ' + (P.sure % 60) + ' sn.') +
      '<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">' + (P.gunId ? '<button type="button" class="btn t" data-tv-sonraki>Sonraki hasta →</button>' : '<button type="button" class="btn t" data-tv-tekrar>Yeniden dene</button>') + '<button type="button" class="btn g" data-tv-menu>Menü</button></div></div>';
    var cb = el.querySelector('[data-tv-cubuk]'); if (cb) cb.hidden = true;
    if (viewer && viewer.arac) viewer.arac(null);
    DN.bridgeSend();
  };

  /* ---------- başlat ---------- */
  var baslat = function (cfg, gunId) {
    sahneYok();
    P = { p: cfg.p, fdi: cfg.fdi, curuk: cfg.curuk || 'okluzal', derin: cfg.derin == null ? 0.5 : cfg.derin, pulpaya: !!cfg.pulpaya, sikayet: cfg.sikayet || ISLEM[cfg.p].d, ad: cfg.ad || AD[Math.floor(Math.random() * AD.length)], adim: 0, konfor: 100, not: [], sure: 0, egeL: {}, egeOk: {}, egeNo: {}, yikandi: {}, gunId: gunId || null };
    if (C.seviye() === 'as' && !cfg.tepsiAtla) P.tepsi = true;
    boya();
  };
  var tepsiHTML = function () {
    var t = V.TEPSI.filter(function (x) { return x.k === ISLEM[P.p].tepsi; })[0], ger = t.g.slice(0, 5), yan = V.ALET.filter(function (a) { return t.g.indexOf(a.k) < 0 && t.u.indexOf(a.k) < 0; }).slice(0, 12);
    if (!P.tepsiSec) { P.tepsiSec = {}; P.tepsiHavuz = C.shuffle(ger.concat(C.shuffle(yan).slice(0, 4))); P.tepsiGer = ger; }
    return '<div class="card" style="max-width:820px"><span class="k">asistan · hazırlık</span><h2>' + X(P.ad) + ' için tepsi: ' + X(ISLEM[P.p].ad) + '</h2><p class="sub">Hekim gelmeden gereken ' + ger.length + ' aleti seç.</p><div class="seg" style="margin:10px 0">' +
      P.tepsiHavuz.map(function (k) { var a = V.alet(k); return '<button type="button" class="chip" data-tv-tsec="' + k + '" aria-pressed="' + !!P.tepsiSec[k] + '">' + X(a.ad) + '</button>'; }).join('') + '</div><button type="button" class="btn t" data-tv-tok>Tepsi hazır</button></div>';
  };
  var menuHTML = function () {
    var g = gunVeri(), hs = gunHasta(g.gun), il = C.ilerleme().tedavi || {};
    var kuyruk = hs.map(function (h, i) { var id = g.gun + '-' + i, y = g.yildiz[id]; return '<span class="' + (y ? 'ok' : '') + '">' + ISLEM[h.p].ik + ' ' + X(ISLEM[h.p].ad) + ' · ' + h.fdi + (y ? ' · ' + '⭐'.repeat(y) : '') + '</span>'; }).join('');
    var tumu = hs.every(function (h, i) { return g.yildiz[g.gun + '-' + i]; });
    var gunKart = '<div class="card"><span class="k">klinik günü ' + (g.gun + 1) + '</span><h2>Bugünün hastaları</h2><div class="tv-kuyruk" style="margin:10px 0 14px">' + kuyruk + '</div>' +
      (tumu ? '<p>Bütün hastalar tamam! ' + C.mine(40) + '</p><button type="button" class="btn t" data-tv-gunbitir>Günü bitir, yarına geç →</button>' : '<button type="button" class="btn t" data-tv-gunbas>Sıradaki hastayı al →</button>') +
      '<p class="sub" style="margin-top:12px;font-size:13px">Her tedavi 3B: freze dokunduğun yeri gerçekten keser. Puanı ölçüm verir: kalan çürük, sağlam doku kaybı, pulpa, katman kalınlığı, çalışma boyu, kök kırığı ve hasta konforu.</p></div>';
    var serbest = '<div class="card"><span class="k">serbest pratik</span><h3>İstediğin tedaviyi seç</h3><div class="tv-secim">' +
      [['dolgu', 46, 'okluzal', 0.5], ['dolgu', 36, 'okluzal-distal', 0.7], ['kanal', 46, 'okluzal', 1], ['kanal', 36, 'okluzal-distal', 1], ['cekim', 46], ['cekim', 36]].map(function (x) {
        var p = il[x[0] + '-' + x[1]]; return '<button type="button" data-tv-serbest="' + x.join('|') + '"><b>' + ISLEM[x[0]].ik + ' ' + X(ISLEM[x[0]].ad) + '</b><small>Diş ' + x[1] + ' · ' + X(V.disAd(x[1])) + (x[2] ? ' · ' + (x[2] === 'okluzal' ? 'oklüzal çürük' : 'oklüzal-distal çürük') : '') + '</small>' + (p != null ? '<span class="chip' + (p >= 85 ? ' on' : '') + '" style="align-self:flex-start">en iyi %' + p + '</span>' : '') + '</button>';
      }).join('') + '</div><p class="sub" style="margin-top:10px;font-size:12.5px">3B diş ve çene modelleri: ' + 'Z-Anatomy · BodyParts3D · CC BY-SA 4.0. Yirmilik dişler modelde yok.</p></div>';
    return '<div class="tv-g" style="grid-template-columns:minmax(0,1fr) minmax(0,1.3fr)">' + gunKart + serbest + '</div>';
  };
  var boya = function () {
    var h = '<div class="tv-ust"><span class="k">3B tedavi</span><div class="seg"><button type="button" class="chip" data-tv-kip="menu" aria-pressed="' + !P + '">Klinik günü · pratik</button>' + (P ? '<button type="button" class="chip" aria-pressed="true">' + X(ISLEM[P.p].ad) + ' · ' + P.fdi + '</button>' : '') + '</div>' + (P && !P.bitti ? '<button type="button" class="btn g s" data-tv-menu style="margin-left:auto">Tedaviyi bırak</button>' : '') + '</div>';
    if (!P) { el.querySelector('[data-tv]').innerHTML = h + menuHTML(); return; }
    if (P.tepsi) { el.querySelector('[data-tv]').innerHTML = h + tepsiHTML(); return; }
    h += '<div class="tv-g"><div class="tv-sahne" data-tv-sahne><div class="tv-yuk">' + C.mine(64, { salla: true }) + '<br>Klinik hazırlanıyor…</div>' +
      '<div class="tv-hud" data-tv-olcu></div><div class="tv-sag">' + (P.p !== 'cekim' ? '<button type="button" data-tv-xray aria-pressed="false">Röntgen</button><button type="button" data-tv-kamera="ust">Üstten</button>' : '') + '<button type="button" data-tv-ses aria-pressed="false">🔇</button></div>' +
      '<div class="tv-konfor" data-tv-konfor></div><div class="tv-cubuk" data-tv-cubuk hidden></div></div><div data-tv-panel></div></div>';
    el.querySelector('[data-tv]').innerHTML = h;
    sahneKur();
  };

  var tikla = function (e) {
    var t = e.target, a;
    if (t.closest('[data-tv-menu]') || t.closest('[data-tv-kip="menu"]')) { sahneYok(); P = null; boya(); DN.bridgeSend(); return; }
    if (t.closest('[data-tv-yeniden]')) { boya(); return; }
    if (t.closest('[data-tv-gunbas]')) { var g = gunVeri(), hs = gunHasta(g.gun), i = hs.findIndex(function (h, j) { return !g.yildiz[g.gun + '-' + j]; }); if (i < 0) i = 0; var c = Object.assign({}, hs[i]); baslat(c, g.gun + '-' + i); return; }
    if (t.closest('[data-tv-gunbitir]')) { var g2 = gunVeri(); g2.gun++; C.ls.set('gun', g2); C.kaydet('tedavi', 'gun', Math.min(100, g2.gun * 20)); boya(); return; }
    if ((a = t.closest('[data-tv-serbest]'))) { var x = a.getAttribute('data-tv-serbest').split('|'); baslat({ p: x[0], fdi: +x[1], curuk: x[2] || null, derin: x[3] ? +x[3] : null, pulpaya: x[0] === 'kanal' }); return; }
    if (t.closest('[data-tv-sonraki]')) { sahneYok(); var g3 = gunVeri(), hs3 = gunHasta(g3.gun), j3 = hs3.findIndex(function (h, j) { return !g3.yildiz[g3.gun + '-' + j]; }); P = null; if (j3 >= 0) baslat(Object.assign({}, hs3[j3]), g3.gun + '-' + j3); else boya(); return; }
    if (t.closest('[data-tv-tekrar]')) { var c2 = { p: P.p, fdi: P.fdi, curuk: P.curuk, derin: P.derin, pulpaya: P.pulpaya, sikayet: P.sikayet, ad: P.ad, tepsiAtla: true }; baslat(c2); return; }
    if (!P) return;
    /* asistan tepsisi */
    if ((a = t.closest('[data-tv-tsec]'))) { var k = a.getAttribute('data-tv-tsec'); P.tepsiSec[k] = !P.tepsiSec[k]; a.setAttribute('aria-pressed', String(!!P.tepsiSec[k])); return; }
    if (t.closest('[data-tv-tok]')) { var dg = P.tepsiGer.filter(function (k2) { return P.tepsiSec[k2]; }).length, fz = Object.keys(P.tepsiSec).filter(function (k2) { return P.tepsiSec[k2] && P.tepsiGer.indexOf(k2) < 0; }).length; C.kaydet('asistan', 'tepsi', Math.max(0, (dg - fz) / P.tepsiGer.length * 100)); C.toast(dg + '/' + P.tepsiGer.length + ' doğru alet' + (fz ? ', ' + fz + ' gereksiz' : '') + '. Hekim tedaviye başlıyor.'); P.tepsi = false; boya(); return; }
    if ((a = t.closest('[data-tv-arac]'))) { aracSec(P.arac === a.getAttribute('data-tv-arac') ? null : a.getAttribute('data-tv-arac')); return; }
    if ((a = t.closest('[data-tv-xray]'))) { var on = a.getAttribute('aria-pressed') !== 'true'; a.setAttribute('aria-pressed', String(on)); if (viewer) viewer.xray(on); return; }
    if ((a = t.closest('[data-tv-kamera]'))) { if (viewer) viewer.kamera(a.getAttribute('data-tv-kamera')); a.setAttribute('data-tv-kamera', a.getAttribute('data-tv-kamera') === 'ust' ? 'yan' : 'ust'); a.textContent = a.getAttribute('data-tv-kamera') === 'ust' ? 'Üstten' : 'Yandan'; return; }
    if ((a = t.closest('[data-tv-ses]'))) { var s = a.getAttribute('aria-pressed') !== 'true'; a.setAttribute('aria-pressed', String(s)); a.textContent = s ? '🔊' : '🔇'; if (viewer && viewer.ses) viewer.ses(s); return; }
    if (t.closest('[data-tv-ileri]')) { if (adimAd() === 'kavite' && P.boya && viewer) { P.boya = false; viewer.boya({}); } ilerle(); return; }
    if ((a = t.closest('[data-tv-anestezi]'))) { P.anestezi = a.getAttribute('data-tv-anestezi') === '1'; C.toast(P.anestezi ? 'Anestezi uygulandı.' : 'Anestezisiz başlandı: hasta dentinde ağrı duyabilir.'); ilerle(); return; }
    if (t.closest('[data-tv-lastik]')) { if (viewer) viewer.lastik(true); ilerle(); return; }
    if (t.closest('[data-tv-cila]')) { DNVOX.cilala(P.D); if (viewer) viewer.yenile(); ilerle(); return; }
    /* kanal */
    if ((a = t.closest('[data-tv-kanal]'))) { P.kanal = +a.getAttribute('data-tv-kanal'); boyaPanel(); if (viewer) viewer.ege(P.kanal, P.egeL[P.kanal] || 0); return; }
    if (t.closest('[data-tv-yika]')) { P.yikandi[P.kanal || 0] = true; C.toast('Kanal sodyum hipokloritle yıkandı.'); return; }
    if (t.closest('[data-tv-egebuyut]')) { var kk = P.kanal || 0; if (!P.yikandi[kk]) P.yikamaEksik = (P.yikamaEksik || 0) + 1; P.yikandi[kk] = false; P.egeNo[kk] = Math.min(3, (P.egeNo[kk] || 0) + 1); if (P.egeL[kk]) { DNVOX.ege(P.D, kk, P.egeL[kk], 0.3 + P.egeNo[kk] * 0.12); if (viewer) viewer.yenile(); } var Kk = P.D.kanallar[kk]; if (P.egeNo[kk] >= 2 && Kk && Math.abs(Kk.boy - (P.egeL[kk] || 0)) <= 0.8) P.egeOk[kk] = true; boyaPanel(); return; }
    if (t.closest('[data-tv-kurut]')) { P.kuru = true; boyaPanel(); return; }
    if (t.closest('[data-tv-guta]')) { var top = 0; P.D.kanallar.forEach(function (q, i) { top += DNVOX.gutaperka(P.D, i); }); P.doluluk = top / Math.max(1, P.D.kanallar.length); if (viewer) { viewer.ege(null); viewer.yenile(); } C.toast('Kanallar gütaperkayla dolduruldu (%' + Math.round(P.doluluk * 100) + ').'); ilerle(); return; }
    /* çekim */
    if ((a = t.closest('[data-tv-davye]'))) { var dv = a.getAttribute('data-tv-davye'), dogru = P.fdi > 30 ? 'altmolar' : 'ustmolar'; if (dv !== dogru) { P.yanlisDavye = true; C.toast('Bu davye bu dişe uymaz: uç biçimi kök yapısına göre seçilir.'); return; } P.davyeOk = true; P.gevOk = false; if (viewer) viewer.davye(); boyaPanel(); return; }
    if (t.closest('[data-tv-cikar]')) { if ((P.gev || 0) < 100) { C.toast('Diş henüz yeterince gevşemedi.'); return; } var u0 = performance.now(); var k3 = function () { var u = Math.min(1, (performance.now() - u0) / 1400); viewer.cikar(u); if (u < 1) requestAnimationFrame(k3); else { P.cikti = true; viewer.soketTik(function () { if (P.adim === 4) { C.toast(P.kirik ? 'Soketde kırık kök ucu kaldı: radyografi ve cerrahi gerekir.' : 'Kökler tam, soket temiz.'); ilerle(); } }); boyaPanel(); } }; requestAnimationFrame(k3); return; }
    if (t.closest('[data-tv-tampon]')) { if (viewer) viewer.tampon(); P.tampon = true; boyaPanel(); return; }
    if ((a = t.closest('[data-tv-oneri]'))) { P.oneri = a.getAttribute('data-tv-oneri'); ilerle(); }
  };
  /* basılı tut düğmesi (diş eti ayırma) */
  var basiliT = null;
  var basBas = function (e) { var b = e.target.closest('[data-tv-bas]'); if (!b || !P) return; e.preventDefault(); clearInterval(basiliT); basiliT = setInterval(function () { P.ayir = Math.min(100, (P.ayir || 0) + 4); var i = el.querySelector('[data-tv-ilerle]'); if (i) i.style.width = P.ayir + '%'; if (!P.anestezi) ac(1); if (P.ayir >= 100) { clearInterval(basiliT); if (viewer) viewer.elevator(); ilerle(); } }, 60); };
  var basBirak = function () { clearInterval(basiliT); };

  var cekimAnestezi = function () {
    if (!viewer || !viewer.anesteziHedef || P.p !== 'cekim' || P.adim !== 0 || P.anestezi) return;
    viewer.anesteziHedef(function (h) {
      var dogru = P.fdi > 30 ? 'ian' : 'bukkal';
      if (h.k !== dogru) { P.yanlisAnestezi = (P.yanlisAnestezi || 0) + 1; ac(8, null); C.toast(h.ad + ': bu dişin anestezisi için yeterli değil.'); return; }
      P.anestezi = true; viewer.anesteziYap(h.k); C.toast('Doğru: ' + h.ad + '.'); boyaPanel();
      var u = 0, tt = setInterval(function () { u += 4; var i = el.querySelector('[data-tv-uyus]'); if (i) i.style.width = u + '%'; if (u >= 100) { clearInterval(tt); P.uyusuk = true; boyaPanel(); } }, 80);
    });
  };

  DN.st.tedavi = {
    init: function (e) {
      el = e; var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
      el.innerHTML = '<div data-tv></div>';
      el.addEventListener('click', tikla);
      el.addEventListener('pointerdown', basBas); window.addEventListener('pointerup', basBirak);
      el.addEventListener('change', function (ev) { if (ev.target.matches('[data-tv-boya]') && P) { P.boya = ev.target.checked; if (viewer) viewer.boya(P.boya ? { 4: [0.95, 0.25, 0.6] } : {}); } });
      el.addEventListener('input', function (ev) {
        if (!ev.target.matches('[data-tv-ege]') || !P) return;
        var k = P.kanal || 0, L = +ev.target.value / 10, eski = P.egeL[k] || 0; P.egeL[k] = Math.max(eski, L);
        var kalan = DNVOX.ege(P.D, k, P.egeL[k], 0.3 + (P.egeNo[k] || 0) * 0.12); if (viewer) { viewer.ege(k, L); viewer.yenile(); }
        var ap = el.querySelector('[data-tv-apeks]'); if (ap) { var kk = P.D.kanallar[k].boy - L; ap.textContent = kk < 0 ? 'TAŞMA' : kk.toFixed(1); ap.style.color = kk < -0.2 ? '#FF8A8A' : kk <= 0.5 ? '#7FF0C8' : '#F7C948'; }
        if (kalan < -0.2) ac(1);
      });
      /* çekim anestezisi: sahne hazır olunca hedefleri göster */
      setInterval(function () { if (P && P.p === 'cekim' && viewer && !P.hedefGosterildi) { P.hedefGosterildi = true; cekimAnestezi(); } }, 300);
      boya();
    },
    show: function (a) { if (a === 'serbest' && P) { sahneYok(); P = null; boya(); } },
    hide: function () { sahneYok(); if (P) { P = null; } if (el) boya(); },
    baslat: baslat,
    durum: function () { return P; }, sahne: function () { return viewer; },
    seviye: function () { if (!P) boya(); },
    ctx: function () {
      if (!P) return { sel: { key: 'dentis.tedavi', title: '3B tedavi · Klinik günü', la: 'Dentis Lab', rows: [], about: 'öğrenci 3B tedavi bölümünde (Klinik günü ya da serbest pratik).' }, chips: ['Dolguda katman neden 2 mm?'] };
      return { sel: { key: 'dentis.tedavi.' + P.p, title: ISLEM[P.p].ad + ' · ' + P.fdi, la: 'Dentis Lab', rows: [], about: 'öğrenci 3B ' + ISLEM[P.p].ad + ' yapıyor (diş ' + P.fdi + '), adım: ' + (ADIM[P.p][P.adim] ? ADIM[P.p][P.adim][1] : 'bitti') + '.' }, chips: [] };
    }
  };
})();
