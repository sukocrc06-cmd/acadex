/* ==========================================================================
   ACADEX DENTİS LAB · 3B tedavi ve Klinik günü (labs/dentis/dn-tedavi.js), 04.12.2026
   #!tedavi            Klinik günü: hastalar sırayla gelir; her hasta bir tedavi (dolgu, kanal, çekim)
   #!tedavi/serbest    Serbest pratik: tedaviyi ve dişi seç
   10 klinik günü / 30 kurgusal hasta (HASTA), sonra tohumlu rastgele. Adımlar serbest gezilir (git); eksik adım puandan düşer (eksikler).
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
  var SOYAD = ['Kaya', 'Demir', 'Şahin', 'Çelik', 'Yıldız', 'Aydın', 'Öztürk', 'Arslan', 'Doğan', 'Koç', 'Kurt', 'Özkan'];
  var ISLEM = {
    dolgu: { ad: 'Kompozit dolgu', ik: '🦷', tepsi: 'kompozit', d: 'Çürüğü temizle, sağlam dokuyu koru, katman katman doldur, ışıkla sertleştir, cilala.' },
    kanal: { ad: 'Kök kanal tedavisi', ik: '🪥', tepsi: 'kanal', d: 'Giriş kavitesini aç, kanalları eğeyle şekillendir ve yıka, gütaperkayla doldur, kaviteyi kapat.' },
    cekim: { ad: 'Diş çekimi', ik: '🩺', tepsi: 'cekim', d: 'Doğru anestezi, diş etini ayır, elevatörle gevşet, doğru davyeyle çıkar, sokete tampon koy.' }
  };
  var CURUK_AD = { okluzal: 'oklüzal çürük', 'okluzal-distal': 'oklüzal-distal çürük', 'okluzal-mezial': 'oklüzal-mezial çürük', bukkal: 'bukkal (boyun) çürüğü' };
  /* 10 klinik günü, 30 kurgusal hasta: [ad, yaş, işlem, diş, çürük, derinlik, kaygı 0-2, şikâyet, not]
     kaygı: hasta konforu daha hızlı düşer. Günler zorlaşır; 10. günden sonra rastgele hastalar. */
  var HASTA = [
    ['Ayşe Kaya', 24, 'dolgu', 46, 'okluzal', 0.3, 0, 'Tatlı yiyince sağ alt dişimde hafif bir sızı oluyor.', 'İlk kez dolgu yaptıracak.'],
    ['Murat Demir', 41, 'dolgu', 36, 'okluzal', 0.45, 0, 'Sol alt azı dişimde kararma fark ettim, ağrısı yok.', 'Taksici; uzun seansı sevmiyor.'],
    ['Hatice Yıldız', 58, 'cekim', 46, null, 0, 0, 'Dişim kırıldı, dolgu yapılamayacağını söylediler.', 'Emekli memur.'],
    ['Deniz Aydın', 19, 'dolgu', 36, 'okluzal-distal', 0.55, 2, 'Soğuk su içince sızlıyor. Çok korkuyorum, iğneyi görmek istemiyorum.', 'Diş hekimi kaygısı yüksek: konforu hızlı düşer.'],
    ['Kemal Şahin', 63, 'cekim', 36, null, 0, 0, 'Dişim sallanıyor, çiğneyemiyorum.', 'İleri diş eti hastalığı.'],
    ['Sevgi Arslan', 35, 'dolgu', 46, 'bukkal', 0.4, 0, 'Diş eti hizasında kahverengi bir leke var, fırçalarken sızlıyor.', 'Hemşire, vardiya arasında geldi.'],
    ['Oğuz Çelik', 29, 'kanal', 46, 'okluzal', 0.95, 1, 'Geceleri zonklayan ağrıdan uyuyamıyorum.', 'Aşçı; iki gecedir uykusuz.'],
    ['Melek Koç', 47, 'dolgu', 36, 'okluzal-mezial', 0.6, 0, 'Diş ipi iki dişin arasında takılıp yırtılıyor.', 'Arayüz çürüğü: önde (mezialde).'],
    ['Burak Öztürk', 33, 'dolgu', 46, 'okluzal', 0.7, 1, 'Dişimde siyah bir delik var, yemek takılıyor.', ''],
    ['Fatma Güneş', 52, 'kanal', 36, 'okluzal-distal', 0.95, 0, 'Sıcak çay içince ağrı başlıyor ve uzun sürüyor.', ''],
    ['Ali Rıza Polat', 71, 'cekim', 26, null, 0, 1, 'Üst sol azı dişim kırıldı, kökü kaldı.', 'Üst çene: kemik daha gözenekli, bukkal infiltrasyon.'],
    ['Zehra Kılıç', 17, 'dolgu', 36, 'okluzal', 0.4, 2, 'Annem getirdi; dişimde leke var ama ağrı yok.', 'Genç hasta, kaygılı.'],
    ['Hakan Erdem', 38, 'dolgu', 46, 'okluzal-distal', 0.8, 0, 'Diş ipi yırtılıyor, soğukta sızlıyor.', 'Kurye.'],
    ['Gül Aksoy', 44, 'kanal', 46, 'okluzal', 1, 1, 'Dişim kendiliğinden ağrıyor, ağrı kesici yetmiyor.', ''],
    ['İsmail Tekin', 66, 'cekim', 16, null, 0, 0, 'Üst sağ azı dişim çürükten kırıldı.', 'Üst çene.'],
    ['Nur Avcı', 27, 'dolgu', 36, 'bukkal', 0.55, 1, 'Azı dişimin yanak tarafında sarı bir leke var, soğukta sızlıyor.', ''],
    ['Selim Kara', 55, 'cekim', 46, null, 0, 1, 'İleri diş eti hastalığı nedeniyle çekim kararı verildi.', 'Kan şekeri kontrolü hekimce sorgulanır (kurgusal vaka).'],
    ['Eda Yurt', 31, 'dolgu', 46, 'okluzal-mezial', 0.65, 1, 'Ortodonti tedavim bitti, arka dişte çürük çıktı.', ''],
    ['Tolga Uçar', 36, 'kanal', 36, 'okluzal-mezial', 0.95, 0, 'Soğuk geçmiyor, ağrı kulağıma vuruyor.', ''],
    ['Pınar Şen', 49, 'dolgu', 36, 'okluzal-distal', 0.85, 1, 'Diş ipi takılıyor, tatlıda sızı uzun sürüyor.', 'Derin çürük: pulpaya yaklaşma.'],
    ['Cem Ateş', 23, 'cekim', 36, null, 0, 1, 'Dişimde büyük çürük var, kökü kaldı.', ''],
    ['Leyla Doğan', 61, 'kanal', 46, 'okluzal-distal', 1, 2, 'Ağrıdan yemek yiyemiyorum. Çok gerginim.', 'Kaygılı hasta.'],
    ['Serkan Bulut', 42, 'dolgu', 46, 'bukkal', 0.7, 0, 'Diş fırçalarken diş eti hizasında keskin sızı.', ''],
    ['Aslı Tunç', 34, 'cekim', 26, null, 0, 2, 'Üstteki dişim tamamen kırıldı. İğneden çok korkuyorum.', 'Üst çene, kaygılı.'],
    ['Rıza Ekinci', 57, 'kanal', 36, 'okluzal', 1, 1, 'Geceleri ağrı kesiciyle uyuyorum.', ''],
    ['Damla Er', 21, 'dolgu', 36, 'okluzal-mezial', 0.9, 2, 'Soğukta çok sızlıyor, ağrıdan korkuyorum.', 'Pulpaya çok yakın: dikkatli temizle.'],
    ['Yavuz Kurt', 45, 'cekim', 46, null, 0, 2, 'Dişim kurtarılamaz dediler. Çekimden çok korkuyorum.', 'Kaygılı hasta.'],
    ['Gizem Altun', 39, 'kanal', 46, 'okluzal-mezial', 1, 2, 'Üç gündür ağrıyor, yüzüm de hafif şişti.', 'Kaygılı hasta, zor vaka.'],
    ['Orhan Yalçın', 68, 'dolgu', 46, 'okluzal-distal', 0.95, 1, 'Dişimde büyük bir delik var, bazen sızlıyor.', 'Çürük pulpaya çok yakın.'],
    ['Sena Işık', 26, 'cekim', 16, null, 0, 2, 'Üst azım kırıldı, çok korkuyorum.', 'Üst çene, kaygılı.']
  ];
  var hastaCfg = function (h) { return { ad: h[0], yas: h[1], p: h[2], fdi: h[3], curuk: h[4], derin: h[5], kaygi: h[6], sikayet: h[7], hnot: h[8], pulpaya: h[2] === 'kanal' }; };
  var GUN_SAY = 10;
  var gunVeri = function () { return C.ls.get('gun', { gun: 0, yildiz: {} }); };
  var gunHasta = function (g) {
    if (g < GUN_SAY) return HASTA.slice(g * 3, g * 3 + 3).map(hastaCfg);
    /* sonsuz mod: tohumlu rastgele */
    var t = g * 7919 + 13, rnd = function (n) { t = (t * 9301 + 49297 + n) % 233280; return t / 233280; };
    return [0, 1, 2].map(function () {
      var r = rnd(1), p = r < 0.45 ? 'dolgu' : r < 0.75 ? 'kanal' : 'cekim', ust = p === 'cekim' && rnd(2) < 0.3;
      var fdi = ust ? (rnd(3) < 0.5 ? 16 : 26) : (rnd(4) < 0.5 ? 36 : 46), cur = ['okluzal', 'okluzal-distal', 'okluzal-mezial', 'bukkal'][Math.floor(rnd(5) * (p === 'kanal' ? 3 : 4))];
      return { ad: AD[Math.floor(rnd(6) * AD.length)] + ' ' + SOYAD[Math.floor(rnd(7) * SOYAD.length)], yas: 18 + Math.floor(rnd(8) * 60), p: p, fdi: fdi, curuk: p === 'cekim' ? null : cur, derin: p === 'kanal' ? 1 : 0.4 + rnd(9) * 0.5, kaygi: Math.floor(rnd(10) * 3), pulpaya: p === 'kanal', sikayet: p === 'kanal' ? 'Uzun süren, gece artan ağrı.' : p === 'cekim' ? 'Tedavisi mümkün olmayan diş.' : 'Soğuk ve tatlıyla kısa süren sızı.', hnot: 'Rastgele hasta (gün ' + (g + 1) + ').' };
    });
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
    '@media(max-width:640px){.tv-olcu{min-width:0;font-size:11px;padding:6px 8px}.tv-sag button{padding:5px 7px;font-size:11px}.tv-konfor{width:96px;font-size:10.5px;top:48px;padding:6px}.tv-konfor .yuz{font-size:22px}.tv-cubuk{flex-wrap:nowrap}.tv-cubuk button{min-width:56px;font-size:10.5px;padding:6px}.tv-sahne{height:62vh;min-height:360px}}' +
    '.tv-adim button{display:flex;gap:9px;align-items:center;padding:8px 10px;border-radius:12px;border:1.5px solid var(--line);font-size:13.5px;font-weight:600;background:#fff;text-align:left;width:100%;color:inherit;cursor:pointer}.tv-adim button:hover{border-color:var(--ink)}' +
    '.tv-adim button b{flex:none;display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:var(--line);font-family:"JetBrains Mono",monospace;font-size:11.5px}.tv-adim button.on{border-color:var(--ink);box-shadow:3px 3px 0 var(--ink)}.tv-adim button.on b{background:var(--teal);color:#fff}.tv-adim button.ok b{background:var(--ok);color:#fff}.tv-adim button.ok{color:var(--muted)}.tv-adim button.eks b{background:#E8B04A;color:#0D1838}' +
    '.tv-oto{width:100%;margin-top:10px;justify-content:center}.tv-oto small{font-weight:600;opacity:.8}.tv-adim button.oto b{background:#2E64B8;color:#fff}' +
    '.tv-nav{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}.tv-nav .btn{flex:1;min-width:0}.tv-sor{margin-top:10px;padding:10px 12px;border-radius:12px;background:#FFF4DF;border:1.5px solid #E8B04A;font-size:13.5px}' +
    '.tv-isik{position:absolute;left:50%;top:14px;transform:translateX(-50%);padding:6px 14px;border-radius:999px;background:rgba(13,24,56,.9);color:#BFD8FF;font:700 13px "JetBrains Mono",monospace;display:none;align-items:center;gap:8px;pointer-events:none}.tv-isik.on{display:flex}.tv-isik i{display:block;width:90px;height:6px;border-radius:9px;background:#2B3B66;overflow:hidden}.tv-isik i b{display:block;height:100%;background:#6FA8FF}' +
    '.tv-gunler{display:flex;gap:4px;margin:8px 0 2px;flex-wrap:wrap}.tv-gunler span{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;font:700 11.5px "JetBrains Mono",monospace;background:#EEF3F2;color:var(--muted)}.tv-gunler span.ok{background:var(--ok);color:#fff}.tv-gunler span.on{background:var(--ink);color:#fff}' +
    '.tv-hk{display:grid;gap:8px;margin:10px 0 14px}.tv-hk div{display:flex;gap:10px;align-items:center;padding:9px 11px;border-radius:14px;border:1.5px solid var(--line-2);background:#fff}.tv-hk div.ok{border-color:var(--ok)}.tv-hk .av{flex:none;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:var(--teal-s);font-weight:800}.tv-hk small{display:block;color:var(--muted);font-size:12px}' +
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
    return '<div class="tv-olcu"><div class="r">Kalan çürük <b>%' + Math.round(m.curukKalan * 100) + '</b></div><div class="r">Sağlam doku kaybı <b>' + Math.round(m.saglamGiden * Math.pow(P.D.h, 3)) + ' mm³</b></div>' + (m.pulpa ? '<div class="r" style="color:var(--bad)">Pulpa açıldı <b>!</b></div>' : P.yakin != null && P.yakin < 2 && P.p === 'dolgu' ? '<div class="r" style="color:' + (P.yakin < 1 ? 'var(--bad)' : '#B7791F') + '">Pulpaya uzaklık <b>~' + P.yakin.toFixed(1) + ' mm</b></div>' : '') +
      (m.kompozit ? '<div class="r">Kompozit <b>' + Math.round(m.kompozit * Math.pow(P.D.h, 3)) + ' mm³</b></div><div class="r">Sertleşmemiş <b>' + m.sertlesmemis + '</b></div>' : '') + (P.p === 'kanal' && P.adim >= 2 ? '<div class="r">Pulpa tavanı açık <b>%' + Math.round(DNVOX.tavanAcik(P.D) * 100) + '</b></div>' : '') + '</div>';
  };
  var konforHTML = function () { var k = P ? Math.max(0, Math.round(P.konfor)) : 100, y = k > 75 ? '🙂' : k > 50 ? '😐' : k > 25 ? '😣' : '😫'; return '<div class="yuz">' + y + '</div>Hasta konforu<div class="tv-bar"><i style="width:' + k + '%"></i></div>'; };
  var hud = function () { if (!el) return; var o = el.querySelector('[data-tv-olcu]'); if (o) o.innerHTML = olcuHTML(); var k = el.querySelector('[data-tv-konfor]'); if (k) k.innerHTML = konforHTML(); };
  var ac = function (n, neden) { if (!P) return; P.konfor = Math.max(0, P.konfor - n * (1 + (P.kaygi || 0) * 0.35)); if (neden) P.not.push(neden); var k = el.querySelector('[data-tv-konfor]'); if (k) { k.classList.add('ac'); setTimeout(function () { k.classList.remove('ac'); }, 400); } };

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
      saat = setInterval(function () { if (!P || P.bitti) return; P.sure++; if (P.sure % (P.kaygi > 1 ? 12 : 20) === 0) ac(2); hud(); isTazele(); }, 1000);
    }).catch(function (e) { kap.querySelector('.tv-yuk').innerHTML = '3B yüklenemedi: ' + X(e.message) + '<br><button type="button" class="btn s" data-tv-yeniden>Yeniden dene</button>'; });
  };
  /* adım metni (ilerle düğmesi) ölçüm değişince kendiliğinden güncellenir */
  var isSon = '', isT = 0;
  var isTazele = function () { if (!P || P.bitti || !el) return; var k = el.querySelector('.tv-is'); if (!k) return; if (P.p === 'kanal' && adimAd() === 'ege') return; var h = isMetni(); if (h !== isSon) { isSon = h; k.innerHTML = h; } };
  var hudT = 0; var hudSoon = function () { var t = Date.now(); if (t - hudT > 180) { hudT = t; hud(); } };

  /* freze olayları: konfor + kurallar */
  var onKes = function (c, arac, dt, p) {
    if (!P) return;
    if (p && P.D && P.p === 'dolgu') { var yk = DNVOX.pulpaYakin(P.D, [p.x, p.y, p.z]); P.yakin = yk; if (yk < 1 && !P.yakinUyari && !(c[3])) { P.yakinUyari = true; C.toast('Pulpaya 1 mm\'den az kaldı! Burada yavaşla: kalan derin çürükte ekskavatör kullan.'); } }
    if ((c[2] || c[3]) && !P.anestezi) ac(c[3] ? 12 : 3, c[3] ? 'Anestezisiz pulpaya ulaşıldı: şiddetli ağrı.' : null);
    if (c[3] && P.p === 'dolgu' && !P.pulpaUyari) { P.pulpaUyari = true; C.toast('Pulpa açıldı! Dolguda pulpayı korumak esastır; bu durumda hekim pulpa kuafajı ya da kanal tedavisi kararı verir.'); }
    if (P.p === 'dolgu' && adimAd() === 'kavite' && arac !== 'ekskavator' && c[1] && P.D && DNVOX.olc(P.D).curukKalan < 0.02) { P.fazla = (P.fazla || 0) + 1; }
    hudSoon(); var t2 = Date.now(); if (t2 - isT > 500) { isT = t2; isTazele(); }
  };
  /* ışık: her 0,9 sn = bir sertleştirme döngüsü (gerçekte ~10–20 sn; üreticinin talimatı esastır). Geri sayım sahnede görünür. */
  var isikT = 0;
  var isikGoster = function (oran, metin) { var g = el && el.querySelector('[data-tv-isik]'); if (!g) return; g.classList.add('on'); g.innerHTML = '💡 ' + metin + '<i><b style="width:' + Math.round(oran * 100) + '%"></b></i>'; clearTimeout(isikT); isikT = setTimeout(function () { g.classList.remove('on'); }, 260); };
  var onIsik = function (dt, p) {
    if (!P) return;
    if (adimAd() === 'adeziv') {
      if (!P.bondOk) { if (!P.isikBos) { P.isikBos = true; C.toast('Önce bond sür; ışık bond tabakasını sertleştirir.'); } return; }
      P.bondIsikSure = Math.min(1.4, (P.bondIsikSure || 0) + dt); isikGoster(P.bondIsikSure / 1.4, Math.max(0, Math.ceil(20 - P.bondIsikSure / 1.4 * 20)) + ' sn');
      if (P.bondIsikSure >= 1.4 && !P.bondIsik) { P.bondIsik = true; C.live('Bond sertleşti'); boyaPanel(); }
      return;
    }
    P.isikSure = (P.isikSure || 0) + dt; isikGoster(P.isikSure / 0.9, Math.max(0, Math.ceil(20 - P.isikSure / 0.9 * 20)) + ' sn');
    if (P.isikSure > 0.9) { P.isikSure = 0; var r = DNVOX.isikla(P.D, [p.x, p.y, p.z], 3.2); if (r.sertlesen) { viewer.yenile(); C.live(r.sertlesen + ' voksel sertleşti'); } if (r.kalin) C.toast('Tabaka çok kalın: 2 mm\'den derin kısım sertleşmedi. İnce katmanlarla çalış.'); hud(); boyaPanel(); }
  };
  /* adeziv: asit (mavi jel) → yıka-kurula (tebeşir beyazı) → bond (amber) → ışık */
  var duvar = function () { return Math.max(1, DNVOX.kaviteDuvar(P.D)); };
  var onAdeziv = function (dt, p, tur) {
    if (!P || adimAd() !== 'adeziv') return;
    var t2 = Date.now(); if (t2 - (P.adzT || 0) < 250) return; P.adzT = t2;
    var dv = duvar();
    if (tur === 'asit') { P.asitOran = Math.min(1, DNVOX.kaplaSay(P.D, 1) / dv); if (P.asitOran > 0.6 && !P.asitOk) { P.asitOk = true; boyaPanel(); } }
    else { P.bondOran = Math.min(1, DNVOX.kaplaSay(P.D, 3) / dv); if (P.bondOran > 0.6 && !P.bondOk) { P.bondOk = true; if (!P.yikaOk) P.not.push('Bond, asit ve yıkama yapılmadan sürüldü.'); boyaPanel(); } }
    var b = el.querySelector('[data-tv-ilerle]'); if (b) b.style.width = Math.round((tur === 'asit' ? P.asitOran : P.bondOran) * 100) + '%';
  };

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
  /* adım tamam mı: ölçümden ve durumdan (serbest gezinmede atlanan adım puandan düşer) */
  /* bir kez tamamlanan adım tamam kalır (ör. giriş kavitesi sonra kompozitle kapanır) */
  var tamam = function (i) { P.okA = P.okA || {}; if (P.okA[i]) return true; var r = tamamHam(i); if (r) P.okA[i] = true; return r; };
  var tamamHam = function (i) {
    var a = ADIM[P.p][i] && ADIM[P.p][i][0], m = P.D ? (P.son || DNVOX.olc(P.D)) : null;
    if (P.p === 'cekim') return a === 'anestezi' ? !!P.anestezi : a === 'ayir' ? (P.ayir || 0) >= 100 : a === 'elevator' ? (P.gev || 0) >= 55 : a === 'davye' ? !!P.davyeOk && (P.gev || 0) >= 100 : a === 'cikar' ? !!P.cikti : a === 'tampon' ? !!P.oneri : false;
    if (a === 'anestezi') return P.p === 'kanal' ? !!P.anestezi : P.anestKarar != null;
    if (a === 'izolasyon') return !!P.lastik;
    if (a === 'kavite') return !!m && m.curukKalan <= 0.05;
    if (a === 'adeziv') return !!(P.asitOk && P.yikaOk && P.bondOk && P.bondIsik);
    if (a === 'kompozit' || a === 'kapat') return !!m && m.kompozit > 0 && m.bosluk < (a === 'kapat' ? 30 : 25) && !m.sertlesmemis;
    if (a === 'cila') return !!P.cila;
    if (a === 'giris') return DNVOX.tavanAcik(P.D) >= 0.6;
    if (a === 'ege') return P.D.kanallar.every(function (q, k) { return P.egeOk[k]; });
    if (a === 'dolum') return (P.doluluk || 0) > 0;
    return false;
  };
  var eksikler = function () { return ADIM[P.p].map(function (x, i) { return i; }).filter(function (i) { return !tamam(i); }); };
  /* serbest gezinme: her adıma git; tamamlanmamış adımdan ileri atlarken uyar */
  var git = function (i) {
    if (!P || P.bitti || P.otoCal) return;
    i = Math.max(0, i);
    if (i > P.adim && !tamam(P.adim)) { P.atlandi = P.atlandi || {}; P.atlandi[P.adim] = true; C.toast('“' + ADIM[P.p][P.adim][1] + '” tamamlanmadı: geri dönmezsen puandan düşer.'); }
    if (adimAd() === 'kavite' && P.boya && viewer) { P.boya = false; viewer.boya({}); }
    if (i >= ADIM[P.p].length) { if (eksikler().length) { P.sorBitir = true; boyaPanel(); return; } bitir(); return; }
    P.adim = i; P.gevOk = false; P.sorBitir = false; P.ziyaret = P.ziyaret || {}; P.ziyaret[i] = true;
    aracSec(null); boyaPanel(); hud();
    if (P.p === 'cekim' && viewer) { var aa = adimAd(); if (aa === 'elevator' && viewer.elevator) viewer.elevator(); if (aa === 'davye' && P.davyeOk && viewer.davye) viewer.davye(); if (aa === 'anestezi' && !P.anestezi) cekimAnestezi(); else if (viewer.hedefTemizle) viewer.hedefTemizle(); }
  };
  var ilerle = function () { if (tamam(P.adim) && P.atlandi) delete P.atlandi[P.adim]; git(P.adim + 1); };
  var aracSec = function (a) { P.arac = a; if (viewer && viewer.arac) viewer.arac(a); el.querySelectorAll('[data-tv-arac]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-tv-arac') === a)); }); };
  var araclar = function () {
    var A = { dolgu: { kavite: ['aerator', 'mikromotor', 'ekskavator'], adeziv: ['asit', 'bond', 'isik'], kompozit: ['kompozit', 'isik'] }, kanal: { giris: ['aerator', 'mikromotor'], kapat: ['kompozit', 'isik'] } };
    var L = (A[P.p] || {})[adimAd()] || [], AD2 = { aerator: ['⚡', 'Aeratör'], mikromotor: ['🌀', 'Mikromotor'], ekskavator: ['🥄', 'Ekskavatör'], asit: ['💧', 'Asit jel'], bond: ['🖌️', 'Bond'], kompozit: ['🧴', 'Kompozit'], isik: ['💡', 'Işık'] };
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
    if (a === 'adeziv') {
      var ch = function (ok, t) { return '<div style="display:flex;gap:7px;align-items:baseline;margin:3px 0"><b style="flex:none;color:' + (ok ? 'var(--ok)' : 'var(--muted)') + '">' + (ok ? '✓' : '○') + '</b><span>' + t + '</span></div>'; };
      var faz = !P.asitOk ? 'asit' : !P.yikaOk ? 'yika' : !P.bondOk ? 'bond' : !P.bondIsik ? 'isik' : 'tamam';
      return ch(P.asitOk, '<b>Asit jel</b>: kavite duvarlarını mavi jelle kapla (gerçekte mine ~15–30 sn)') + ch(P.yikaOk, '<b>Yıka ve kurula</b>: jel gider, mine tebeşir beyazı görünür') + ch(P.bondOk, '<b>Bond</b>: fırçayla ince ve eşit sür') + ch(P.bondIsik, '<b>Işık</b>: bondu sertleştir') +
        (faz === 'asit' || faz === 'bond' ? '<div class="tv-ilerle" style="margin-top:6px"><i data-tv-ilerle style="width:' + Math.round(((faz === 'asit' ? P.asitOran : P.bondOran) || 0) * 100) + '%"></i></div>' : '') +
        (faz === 'yika' ? '<button type="button" class="btn t s" data-tv-yikakuru>Yıka ve kurula</button>' : '') + (faz === 'tamam' ? '<button type="button" class="btn t s" data-tv-ileri>Doldurmaya geç →</button>' : '') +
        '<small style="display:block;margin-top:6px;color:var(--muted)">Kaplanmış yüzey: asit <b>%' + Math.round((P.asitOran || 0) * 100) + '</b> · bond <b>%' + Math.round((P.bondOran || 0) * 100) + '</b></small>';
    }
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
      (P.hnot ? '<p class="sub" style="margin:4px 0 0;font-size:12.5px">' + (P.yas ? P.yas + ' yaş · ' : '') + X(P.hnot) + (P.kaygi > 1 ? ' 😟' : '') + '</p>' : '') +
      '<div class="tv-adim" role="list">' + ADIM[P.p].map(function (s, i) { var ok = tamam(i), eks = !ok && ((P.atlandi && P.atlandi[i]) || i < P.adim), ot = ok && P.oto && P.oto[s[0]]; return '<button type="button" role="listitem" data-tv-git="' + i + '"' + (P.otoCal ? ' disabled' : '') + ' class="' + (i === P.adim ? 'on' : ot ? 'ok oto' : ok ? 'ok' : eks ? 'eks' : '') + '" aria-current="' + (i === P.adim ? 'step' : 'false') + '" title="' + (ok ? 'Tamam' : eks ? 'Eksik kaldı' : 'Bu adıma git') + '"><b>' + (ot ? '⚙' : ok ? '✓' : eks ? '!' : i + 1) + '</b>' + X(s[1]) + (ot ? ' <small style="color:#2E64B8">otomatik</small>' : '') + '</button>'; }).join('') + '</div>' +
      '<div class="tv-is">' + isMetni() + '</div>' +
      (P.sorBitir ? '<div class="tv-sor"><b>' + eksikler().length + ' adım eksik:</b> ' + eksikler().map(function (i) { return X(ADIM[P.p][i][1]); }).join(', ') + '. Eksik her adım puandan düşer.<div class="tv-nav"><button type="button" class="btn g s" data-tv-git="' + eksikler()[0] + '">Eksiğe dön</button><button type="button" class="btn t s" data-tv-bitiron>Yine de bitir</button></div></div>' : '') +
      (P.otoCal ? '<div class="tv-sor" style="background:#E8F1FF;border-color:#6FA8FF">⚙ Otomatik yapılıyor: aleti izle…</div>' : (tamam(P.adim) ? '' : '<button type="button" class="btn t s tv-oto" data-tv-oto>⚙ Adımı otomatik tamamla <small>(yarım puan)</small></button>')) +
      '<div class="tv-nav"' + (P.otoCal ? ' inert style="opacity:.45"' : '') + '><button type="button" class="btn g s" data-tv-git="' + (P.adim - 1) + '"' + (P.adim ? '' : ' disabled') + '>← Önceki</button><button type="button" class="btn g s" data-tv-git="' + (P.adim + 1) + '">' + (P.adim === ADIM[P.p].length - 1 ? 'Bitir' : 'Sonraki →') + '</button><button type="button" class="btn g s" data-tv-bitirsor>Tedaviyi bitir</button></div></div>';
    var cb = el.querySelector('[data-tv-cubuk]'); if (cb) { var h = P.otoCal ? '' : araclar(); cb.innerHTML = h; cb.hidden = !h; }
    if (P.p === 'cekim') cekimJest();
  };

  /* ---------- adımı otomatik tamamla: alet işi kendisi yapar (animasyon), adım tamam sayılır, puanın yarısı düşer ---------- */
  var VX = function () { return window.DNVOX; };
  var noktalar = function (D, f, sirala) { var L = []; for (var i = 0; i < D.mat.length; i++) if (f(i)) L.push(DNVOX.merkez(D, i)); if (sirala) L.sort(sirala); return L; };
  var seyrek = function (L, n) { if (L.length <= n) return L; var o = [], adim = L.length / n; for (var k = 0; k < n; k++) o.push(L[Math.floor(k * adim)]); return o; };
  var kom6 = function (D) { return [1, -1, D.nx, -D.nx, D.nx * D.ny, -D.nx * D.ny]; };
  var duvarMi = function (D, i, K) { if (!D.mat[i] || D.dens[i] <= 0.5) return false; for (var k = 0; k < 6; k++) { var j = i + K[k]; if (D.orij[j] && (!D.mat[j] || D.dens[j] <= 0.5)) return true; } return false; };
  var bekle = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var otoAlet = function (a, L, ms) { return new Promise(function (r) { if (!viewer || !viewer.oto || !L.length) return r(); viewer.oto(a, L, ms, r); }); };
  /* kavite açılışı: çürüğün üstündeki (bukkal çürükte dışındaki) mine/dentin kaldırılır, sonra kalan çürük ekskavatörle */
  var otoKaviteBitir = function (D) {
    var bukkal = P.curuk === 'bukkal', yon = bukkal ? (P.fdi === 46 ? -1 : 1) : 0, K = [];
    for (var i = 0; i < D.mat.length; i++) if (D.mat[i] === 4) K.push(i);
    var x, y, z, j;
    K.forEach(function (i) {
      x = i % D.nx; y = Math.floor(i / D.nx) % D.ny; z = Math.floor(i / (D.nx * D.ny));
      if (!bukkal) { for (var yy = y + 1; yy < D.ny; yy++) { j = x + D.nx * (yy + D.ny * z); if (D.mat[j] === 1 || D.mat[j] === 2) { D.mat[j] = 0; D.dens[j] = 0; } } }
      else { for (var xx = x + yon; xx >= 0 && xx < D.nx; xx += yon) { j = xx + D.nx * (y + D.ny * z); if (D.mat[j] === 1 || D.mat[j] === 2) { D.mat[j] = 0; D.dens[j] = 0; } } }
    });
    K.forEach(function (i) { DNVOX.kes(D, DNVOX.merkez(D, i), 0.5, 'ekskavator', 1); });
    for (var q = 0; q < D.mat.length; q++) if (D.mat[q] === 4) { D.mat[q] = 0; D.dens[q] = 0; }
  };
  var otoDoldur = function (D, ust) { for (var i = 0; i < D.mat.length; i++) if (D.orij[i] && (!D.mat[i] || D.dens[i] <= 0.5) && DNVOX.merkez(D, i)[1] >= ust) { D.mat[i] = 6; D.dens[i] = 1; } };
  var otoTamamla = function () {
    if (!P || P.bitti || P.otoCal || !viewer) return;
    var a = adimAd(), D = P.D, i0 = P.adim; P.otoCal = true; aracSec(null); boyaPanel();
    var akis;
    if (P.p === 'cekim') {
      var salla = function (ms, hedef) { return new Promise(function (r) { var t0 = performance.now(), g0 = P.gev || 0; var k = function () { if (!viewer || !P) return; var u = Math.min(1, (performance.now() - t0) / ms); viewer.salla(Math.sin(u * Math.PI * 6) * 0.8, P.gev / 100); P.gev = g0 + (hedef - g0) * u; hudSoon(); if (u < 1) requestAnimationFrame(k); else { viewer.salla(0, P.gev / 100); r(); } }; requestAnimationFrame(k); }); };
      if (a === 'anestezi') akis = Promise.resolve().then(function () { if (viewer.hedefTemizle) viewer.hedefTemizle(); viewer.anesteziYap(P.fdi > 30 ? 'ian' : 'bukkal'); P.anestezi = true; return bekle(1700); }).then(function () { P.uyusuk = true; });
      else if (a === 'ayir') akis = new Promise(function (r) { var t = setInterval(function () { P.ayir = Math.min(100, (P.ayir || 0) + 5); if (P.ayir >= 100) { clearInterval(t); r(); } }, 50); }).then(function () { viewer.elevator(); return bekle(500); });
      else if (a === 'elevator') { viewer.elevator(); akis = salla(1800, Math.max(55, P.gev || 0)); }
      else if (a === 'davye') { P.davyeOk = true; viewer.davye(); akis = bekle(500).then(function () { return salla(1800, 100); }); }
      else if (a === 'cikar') { P.gev = 100; akis = new Promise(function (r) { var u0 = performance.now(); var k3 = function () { if (!viewer || !P) return; var u = Math.min(1, (performance.now() - u0) / 1400); viewer.cikar(u); if (u < 1) requestAnimationFrame(k3); else { P.cikti = true; r(); } }; requestAnimationFrame(k3); }); }
      else if (a === 'tampon') { viewer.tampon(); P.tampon = true; P.oneri = 'b'; akis = bekle(700); }
    } else if (a === 'anestezi') { P.anestezi = true; P.anestKarar = true; akis = bekle(300); }
    else if (a === 'izolasyon') { viewer.lastik(true); P.lastik = true; akis = bekle(500); }
    else if (a === 'kavite') {
      var Lc = noktalar(D, function (i) { return D.mat[i] === 4; }, function (p, q) { return q[1] - p[1]; });
      akis = otoAlet('aerator', seyrek(Lc.slice(0, Math.ceil(Lc.length * 0.3)), 90), 1500).then(function () { return otoAlet('mikromotor', seyrek(Lc.slice(Math.ceil(Lc.length * 0.3)), 120), 1800); }).then(function () { otoKaviteBitir(D); viewer.yenile(); });
    } else if (a === 'adeziv') {
      var K6 = kom6(D), W = noktalar(D, function (i) { return duvarMi(D, i, K6); }), kaplaHepsi = function (v) { W.forEach(function (p) { DNVOX.kapla(D, p, 0.2, v, true); }); viewer.yenile(); };
      akis = otoAlet('asit', seyrek(W, 70), 1500).then(function () { kaplaHepsi(1); P.asitOk = true; P.asitOran = 1; boyaPanel(); viewer.su(1.6); return bekle(1700); })
        .then(function () { DNVOX.kaplaDegis(D, 1, 2); P.yikaOk = true; viewer.yenile(); boyaPanel(); return otoAlet('bond', seyrek(W, 70), 1300); })
        .then(function () { kaplaHepsi(3); P.bondOk = true; P.bondOran = 1; boyaPanel(); var c = W.reduce(function (s2, p) { return [s2[0] + p[0] / W.length, s2[1] + p[1] / W.length, s2[2] + p[2] / W.length]; }, [0, 0, 0]); return otoAlet('isik', [c], 1500); })
        .then(function () { P.bondIsik = true; });
    } else if (a === 'kompozit' || a === 'kapat') {
      var taban = a === 'kapat' ? D.cej - 1.5 : -1e9, Lb = noktalar(D, function (i) { return D.orij[i] && (!D.mat[i] || D.dens[i] <= 0.5) && DNVOX.merkez(D, i)[1] >= taban; }, function (p, q) { return p[1] - q[1]; });
      akis = otoAlet('kompozit', seyrek(Lb, 120), 2000).then(function () { otoDoldur(D, taban); viewer.yenile(); var c = Lb.length ? Lb[Lb.length - 1] : [D.mn[0] / 2 + D.mx[0] / 2, D.top, D.mn[2] / 2 + D.mx[2] / 2]; return otoAlet('isik', [c], 1300); }).then(function () { for (var i = 0; i < D.mat.length; i++) if (D.mat[i] === 5) D.mat[i] = 6; viewer.yenile(); });
    } else if (a === 'cila') { DNVOX.cilala(D); P.cila = true; viewer.yenile(); akis = bekle(400); }
    else if (a === 'giris') {
      var cx = (D.mn[0] + D.mx[0]) / 2, cz = (D.mn[2] + D.mx[2]) / 2, sec = function (i) { if (!D.orij[i] || !D.mat[i] || D.mat[i] === 3) return false; var p = DNVOX.merkez(D, i); return p[1] > D.cej - 1.5 && Math.hypot(p[0] - cx, p[2] - cz) < 3.2; };
      var Lg = noktalar(D, sec, function (p, q) { return q[1] - p[1]; });
      akis = otoAlet('aerator', seyrek(Lg.slice(0, Math.ceil(Lg.length * 0.35)), 80), 1300).then(function () { return otoAlet('mikromotor', seyrek(Lg.slice(Math.ceil(Lg.length * 0.35)), 100), 1700); }).then(function () { for (var i = 0; i < D.mat.length; i++) if (sec(i)) { D.mat[i] = 0; D.dens[i] = 0; } viewer.yenile(); });
    } else if (a === 'ege') {
      akis = D.kanallar.reduce(function (pr, Kk, k) {
        return pr.then(function () {
          P.kanal = k; var hedefL = Math.max(0.5, Kk.boy - 0.3);
          return [0, 1, 2].reduce(function (p2, no) { return p2.then(function () { return new Promise(function (r) { var t0 = performance.now(); var f = function () { if (!viewer || !P) return; var u = Math.min(1, (performance.now() - t0) / 700); viewer.ege(k, hedefL * u, [15, 20, 25, 30][no]); if (u < 1) requestAnimationFrame(f); else { DNVOX.ege(D, k, hedefL, 0.3 + no * 0.12); viewer.yenile(); if (viewer.yika) viewer.yika(k); setTimeout(r, 450); } }; requestAnimationFrame(f); }); }); }, Promise.resolve())
            .then(function () { P.egeL[k] = hedefL; P.egeNo[k] = 2; P.yikandi[k] = true; P.egeOk[k] = true; });
        });
      }, Promise.resolve()).then(function () { viewer.ege(null); });
    } else if (a === 'dolum') {
      P.kuru = true; D.kanallar.forEach(function (q, i) { viewer.kon(i, 'kagit'); });
      akis = bekle(1500).then(function () { var top = 0; D.kanallar.forEach(function (q, i) { top += DNVOX.gutaperka(D, i); viewer.kon(i, 'guta'); }); P.doluluk = top / Math.max(1, D.kanallar.length); viewer.yenile(); return bekle(1200); });
    }
    if (!akis) { P.otoCal = false; boyaPanel(); return; }
    akis.then(function () {
      if (!P || P.adim !== i0) return;
      P.otoCal = false; P.oto = P.oto || {}; P.oto[a] = true; P.okA = P.okA || {}; P.okA[i0] = true; if (P.atlandi) delete P.atlandi[i0];
      C.toast('“' + ADIM[P.p][i0][1] + '” otomatik tamamlandı (bu adımın puanının yarısı düşer).'); hud();
      git(i0 + 1);
    }).catch(function (e) { if (P) { P.otoCal = false; boyaPanel(); } C.toast('Otomatik tamamlama yapılamadı: ' + X(String(e && e.message || e))); });
  };

  /* ---------- bitir: puan ---------- */
  var bitir = function () {
    P.bitti = true; if (saat) { clearInterval(saat); saat = null; }
    var puan = 100, mad = [], m = P.D ? DNVOX.olc(P.D) : null, OT = P.oto || {};
    if (P.p === 'dolgu') {
      var ck = Math.round(m.curukKalan * 100), sg = m.saglamOran;
      puan -= ck * 3; mad.push([ck <= 5, 'Kalan çürük %' + ck]);
      /* otomatik kavitede açılış kesimi ölçülmez: o adım zaten yarım puan */
      var sk = OT.kavite ? 0 : sg > 3 ? 25 : sg > 1.8 ? 12 : 0; puan -= sk; if (!OT.kavite) mad.push([sk === 0, 'Sağlam doku koruma ' + (sk ? '(fazla kesim)' : '(iyi)')]);
      if (m.pulpa) { puan -= 30; mad.push([false, 'Pulpa açıldı']); }
      if (m.kalinTabaka) { puan -= 10; mad.push([false, '2 mm\'den kalın tabaka']); } else mad.push([true, 'Katmanlar ince ve sertleşti']);
      if (P.derin > 0.5 && !P.anestezi) { puan -= 10; mad.push([false, 'Derin çürükte anestezi yapılmadı']); }
    } else if (P.p === 'kanal') {
      var tas = m.tasma; if (tas > 0.2) { puan -= 25; mad.push([false, 'Apeks taşması ' + tas.toFixed(1) + ' mm']); } else mad.push([true, 'Çalışma boyu doğru']);
      var dol = P.doluluk || 0; puan -= Math.round((1 - dol) * 40); mad.push([dol > 0.85, 'Kanal doluluğu %' + Math.round(dol * 100)]);
      if (P.yikamaEksik) { puan -= P.yikamaEksik * 5; mad.push([false, P.yikamaEksik + ' kez yıkamadan eğe değiştirildi']); } else mad.push([true, 'Her eğe sonrası yıkama']);
      var sg2 = m.saglamOran; if (sg2 > 4 && !OT.giris) { puan -= 10; mad.push([false, 'Giriş kavitesi fazla geniş']); }
    } else {
      if (P.yanlisAnestezi) { puan -= 15 * P.yanlisAnestezi; mad.push([false, 'Yanlış anestezi noktası (' + P.yanlisAnestezi + ')']); } else mad.push([true, 'Doğru anestezi']);
      if (P.yanlisDavye) { puan -= 10; mad.push([false, 'Yanlış davye seçimi']); } else mad.push([true, 'Doğru davye']);
      if (P.kirik) { puan -= 35; mad.push([false, 'Kök kırığı']); } else mad.push([true, 'Kök bütün çıktı']);
      if (P.oneri !== 'b') { puan -= 10; mad.push([false, 'Çekim sonrası öneri']); } else mad.push([true, 'Doğru çekim sonrası öneri']);
    }
    /* serbest gezinme: tamamlanmamış adımlar */
    /* adım değeri = 100 / adım sayısı: eksik adım tamamını, otomatik adım yarısını götürür */
    var deger = 100 / ADIM[P.p].length, ek = eksikler();
    ek.forEach(function (i) { puan -= deger; mad.push([false, 'Eksik adım: ' + ADIM[P.p][i][1]]); });
    Object.keys(P.oto || {}).forEach(function (k) { var s2 = ADIM[P.p].filter(function (x) { return x[0] === k; })[0]; if (!s2) return; puan -= deger / 2; mad.push([false, 'Otomatik yapıldı (yarım puan): ' + s2[1]]); });
    if (P.p === 'dolgu') {
      if (m.kompozit && !P.bondOk) { puan -= 15; mad.push([false, 'Bond sürülmeden dolgu: kenar sızıntısı ve kopma riski']); }
      else if (m.kompozit && !P.asitOk) { puan -= 6; mad.push([false, 'Asitlenmeden bond: bağlanma zayıf']); }
      if (m.kompozit && !P.lastik) { puan -= 6; mad.push([false, 'İzolasyonsuz bağlama: tükürük kontaminasyonu']); }
    }
    if (!ek.length) mad.push([true, 'Bütün adımlar tamam']);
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
    P = { p: cfg.p, fdi: cfg.fdi, curuk: cfg.curuk || 'okluzal', derin: cfg.derin == null ? 0.5 : cfg.derin, pulpaya: !!cfg.pulpaya, sikayet: cfg.sikayet || ISLEM[cfg.p].d, ad: cfg.ad || AD[Math.floor(Math.random() * AD.length)], yas: cfg.yas || null, hnot: cfg.hnot || '', kaygi: cfg.kaygi || 0, adim: 0, ziyaret: { 0: true }, konfor: 100, not: [], sure: 0, egeL: {}, egeOk: {}, egeNo: {}, yikandi: {}, gunId: gunId || null };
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
    var gunler = '<div class="tv-gunler" aria-label="10 klinik günü">' + Array.from({ length: GUN_SAY }, function (x, d) { var y = [0, 1, 2].reduce(function (t, i) { return t + (g.yildiz[d + '-' + i] || 0); }, 0); return '<span class="' + (d === g.gun ? 'on' : d < g.gun ? 'ok' : '') + '" title="Gün ' + (d + 1) + (y ? ' · ' + y + ' yıldız' : '') + '">' + (d + 1) + '</span>'; }).join('') + (g.gun >= GUN_SAY ? '<span class="on" title="Sonsuz klinik">∞</span>' : '') + '</div>';
    var kuyruk = hs.map(function (h, i) { var id = g.gun + '-' + i, y = g.yildiz[id]; return '<div class="' + (y ? 'ok' : '') + '"><span class="av">' + X((h.ad || '?').charAt(0)) + '</span><span style="flex:1;min-width:0"><b>' + X(h.ad) + '</b>' + (h.yas ? ', ' + h.yas : '') + (h.kaygi > 1 ? ' 😟' : '') + '<small>' + ISLEM[h.p].ik + ' ' + X(ISLEM[h.p].ad) + ' · diş ' + h.fdi + (h.curuk ? ' · ' + X(CURUK_AD[h.curuk] || h.curuk) : '') + '</small><small>“' + X(h.sikayet) + '”</small></span>' + (y ? '<b>' + '⭐'.repeat(y) + '</b>' : '') + '</div>'; }).join('');
    var tumu = hs.every(function (h, i) { return g.yildiz[g.gun + '-' + i]; });
    var gunKart = '<div class="card"><span class="k">klinik günü ' + (g.gun + 1) + (g.gun < GUN_SAY ? ' / ' + GUN_SAY : ' · sonsuz klinik') + '</span><h2>Bugünün hastaları</h2>' + gunler + '<div class="tv-hk">' + kuyruk + '</div>' +
      (tumu ? '<p>Bütün hastalar tamam! ' + C.mine(40) + '</p><button type="button" class="btn t" data-tv-gunbitir>Günü bitir, yarına geç →</button>' : '<button type="button" class="btn t" data-tv-gunbas>Sıradaki hastayı al →</button>') +
      '<p class="sub" style="margin-top:12px;font-size:13px">Her tedavi 3B: freze dokunduğun yeri gerçekten keser. Adımlar arasında serbestçe gezebilirsin; eksik bıraktığın adım puandan düşer. Hastalar ve öyküleri kurgusaldır.</p></div>';
    var SB = [['dolgu', 46, 'okluzal', 0.5], ['dolgu', 36, 'okluzal-distal', 0.7], ['dolgu', 46, 'okluzal-mezial', 0.65], ['dolgu', 36, 'bukkal', 0.5], ['kanal', 46, 'okluzal', 1], ['kanal', 36, 'okluzal-distal', 1], ['cekim', 46], ['cekim', 36], ['cekim', 26]];
    var serbest = '<div class="card"><span class="k">serbest pratik</span><h3>İstediğin tedaviyi seç</h3><div class="tv-secim">' +
      SB.map(function (x) {
        var p = il[x[0] + '-' + x[1]]; return '<button type="button" data-tv-serbest="' + x.join('|') + '"><b>' + ISLEM[x[0]].ik + ' ' + X(ISLEM[x[0]].ad) + '</b><small>Diş ' + x[1] + ' · ' + X(V.disAd(x[1])) + (x[2] ? ' · ' + X(CURUK_AD[x[2]]) : '') + '</small>' + (p != null ? '<span class="chip' + (p >= 85 ? ' on' : '') + '" style="align-self:flex-start">en iyi %' + p + '</span>' : '') + '</button>';
      }).join('') + '</div><p class="sub" style="margin-top:10px;font-size:12.5px">3B diş ve çene modelleri: ' + 'Z-Anatomy · BodyParts3D · CC BY-SA 4.0. Yirmilik dişler modelde yok.</p></div>';
    return '<div class="tv-g" style="grid-template-columns:minmax(0,1fr) minmax(0,1.3fr)">' + gunKart + serbest + '</div>';
  };
  var boya = function () {
    var h = '<div class="tv-ust"><span class="k">3B tedavi</span><div class="seg"><button type="button" class="chip" data-tv-kip="menu" aria-pressed="' + !P + '">Klinik günü · pratik</button>' + (P ? '<button type="button" class="chip" aria-pressed="true">' + X(ISLEM[P.p].ad) + ' · ' + P.fdi + '</button>' : '') + '</div>' + (P && !P.bitti ? '<button type="button" class="btn g s" data-tv-menu style="margin-left:auto">Tedaviyi bırak</button>' : '') + '</div>';
    if (!P) { el.querySelector('[data-tv]').innerHTML = h + menuHTML(); return; }
    if (P.tepsi) { el.querySelector('[data-tv]').innerHTML = h + tepsiHTML(); return; }
    h += '<div class="tv-g"><div class="tv-sahne" data-tv-sahne><div class="tv-yuk">' + C.mine(64, { salla: true }) + '<br>Klinik hazırlanıyor…</div>' +
      '<div class="tv-hud" data-tv-olcu></div><div class="tv-sag">' + (P.p !== 'cekim' ? '<button type="button" data-tv-xray aria-pressed="false">Röntgen</button><button type="button" data-tv-kamera="ust">Üstten</button>' : '') + '<button type="button" data-tv-ses aria-pressed="false">🔇</button></div>' +
      '<div class="tv-isik" data-tv-isik></div><div class="tv-konfor" data-tv-konfor></div><div class="tv-cubuk" data-tv-cubuk hidden></div></div><div data-tv-panel></div></div>';
    el.querySelector('[data-tv]').innerHTML = h;
    sahneKur();
  };

  var tikla = function (e) {
    var t = e.target, a;
    if (t.closest('[data-tv-menu]') || t.closest('[data-tv-kip="menu"]')) { sahneYok(); P = null; boya(); DN.bridgeSend(); return; }
    if (t.closest('[data-tv-yeniden]')) { boya(); return; }
    if (t.closest('[data-tv-gunbas]')) { var g = gunVeri(), hs = gunHasta(g.gun), i = hs.findIndex(function (h, j) { return !g.yildiz[g.gun + '-' + j]; }); if (i < 0) i = 0; var c = Object.assign({}, hs[i]); baslat(c, g.gun + '-' + i); return; }
    if (t.closest('[data-tv-gunbitir]')) { var g2 = gunVeri(); g2.gun++; C.ls.set('gun', g2); C.kaydet('tedavi', 'gun', Math.min(100, g2.gun * 10)); boya(); return; }
    if ((a = t.closest('[data-tv-serbest]'))) { var x = a.getAttribute('data-tv-serbest').split('|'); baslat({ p: x[0], fdi: +x[1], curuk: x[2] || null, derin: x[3] ? +x[3] : null, pulpaya: x[0] === 'kanal' }); return; }
    if ((a = t.closest('[data-tv-gungec]'))) { var gg = gunVeri(); gg.secili = +a.getAttribute('data-tv-gungec'); C.ls.set('gun', gg); boya(); return; }
    if (t.closest('[data-tv-sonraki]')) { sahneYok(); var g3 = gunVeri(), hs3 = gunHasta(g3.gun), j3 = hs3.findIndex(function (h, j) { return !g3.yildiz[g3.gun + '-' + j]; }); P = null; if (j3 >= 0) baslat(Object.assign({}, hs3[j3]), g3.gun + '-' + j3); else boya(); return; }
    if (t.closest('[data-tv-tekrar]')) { var c2 = { p: P.p, fdi: P.fdi, curuk: P.curuk, derin: P.derin, pulpaya: P.pulpaya, sikayet: P.sikayet, ad: P.ad, yas: P.yas, hnot: P.hnot, kaygi: P.kaygi, tepsiAtla: true }; baslat(c2); return; }
    if (!P) return;
    /* asistan tepsisi */
    if ((a = t.closest('[data-tv-tsec]'))) { var k = a.getAttribute('data-tv-tsec'); P.tepsiSec[k] = !P.tepsiSec[k]; a.setAttribute('aria-pressed', String(!!P.tepsiSec[k])); return; }
    if (t.closest('[data-tv-tok]')) { var dg = P.tepsiGer.filter(function (k2) { return P.tepsiSec[k2]; }).length, fz = Object.keys(P.tepsiSec).filter(function (k2) { return P.tepsiSec[k2] && P.tepsiGer.indexOf(k2) < 0; }).length; C.kaydet('asistan', 'tepsi', Math.max(0, (dg - fz) / P.tepsiGer.length * 100)); C.toast(dg + '/' + P.tepsiGer.length + ' doğru alet' + (fz ? ', ' + fz + ' gereksiz' : '') + '. Hekim tedaviye başlıyor.'); P.tepsi = false; boya(); return; }
    if ((a = t.closest('[data-tv-git]'))) { if (!a.disabled) git(+a.getAttribute('data-tv-git')); return; }
    if (t.closest('[data-tv-oto]')) { otoTamamla(); return; }
    if (t.closest('[data-tv-bitirsor]')) { if (eksikler().length) { P.sorBitir = true; boyaPanel(); } else bitir(); return; }
    if (t.closest('[data-tv-bitiron]')) { bitir(); return; }
    if (t.closest('[data-tv-yikakuru]')) { if (!P.asitOk) { C.toast('Önce asit jel sür.'); return; } DNVOX.kaplaDegis(P.D, 1, 2); P.yikaOk = true; if (viewer) { viewer.su(1.6); viewer.yenile(); } C.toast('Asit yıkandı, kurulandı: mine tebeşir beyazı.'); boyaPanel(); return; }
    if ((a = t.closest('[data-tv-arac]'))) { aracSec(P.arac === a.getAttribute('data-tv-arac') ? null : a.getAttribute('data-tv-arac')); return; }
    if ((a = t.closest('[data-tv-xray]'))) { var on = a.getAttribute('aria-pressed') !== 'true'; a.setAttribute('aria-pressed', String(on)); if (viewer) viewer.xray(on); return; }
    if ((a = t.closest('[data-tv-kamera]'))) { if (viewer) viewer.kamera(a.getAttribute('data-tv-kamera')); a.setAttribute('data-tv-kamera', a.getAttribute('data-tv-kamera') === 'ust' ? 'yan' : 'ust'); a.textContent = a.getAttribute('data-tv-kamera') === 'ust' ? 'Üstten' : 'Yandan'; return; }
    if ((a = t.closest('[data-tv-ses]'))) { var s = a.getAttribute('aria-pressed') !== 'true'; a.setAttribute('aria-pressed', String(s)); a.textContent = s ? '🔊' : '🔇'; if (viewer && viewer.ses) viewer.ses(s); return; }
    if (t.closest('[data-tv-ileri]')) { if (adimAd() === 'kavite' && P.boya && viewer) { P.boya = false; viewer.boya({}); } ilerle(); return; }
    if ((a = t.closest('[data-tv-anestezi]'))) { P.anestezi = a.getAttribute('data-tv-anestezi') === '1'; P.anestKarar = P.anestezi; C.toast(P.anestezi ? 'Anestezi uygulandı.' : 'Anestezisiz başlandı: hasta dentinde ağrı duyabilir.'); ilerle(); return; }
    if (t.closest('[data-tv-lastik]')) { if (viewer) viewer.lastik(true); P.lastik = true; ilerle(); return; }
    if (t.closest('[data-tv-cila]')) { DNVOX.cilala(P.D); P.cila = true; if (viewer) viewer.yenile(); ilerle(); return; }
    /* kanal */
    if ((a = t.closest('[data-tv-kanal]'))) { P.kanal = +a.getAttribute('data-tv-kanal'); boyaPanel(); if (viewer) viewer.ege(P.kanal, P.egeL[P.kanal] || 0, [15, 20, 25, 30][P.egeNo[P.kanal] || 0]); return; }
    if (t.closest('[data-tv-yika]')) { P.yikandi[P.kanal || 0] = true; if (viewer && viewer.yika) viewer.yika(P.kanal || 0); C.toast('Kanal sodyum hipokloritle yıkandı.'); return; }
    if (t.closest('[data-tv-egebuyut]')) { var kk = P.kanal || 0; if (!P.yikandi[kk]) P.yikamaEksik = (P.yikamaEksik || 0) + 1; P.yikandi[kk] = false; P.egeNo[kk] = Math.min(3, (P.egeNo[kk] || 0) + 1); if (P.egeL[kk]) { DNVOX.ege(P.D, kk, P.egeL[kk], 0.3 + P.egeNo[kk] * 0.12); if (viewer) viewer.yenile(); } var Kk = P.D.kanallar[kk]; if (P.egeNo[kk] >= 2 && Kk && Math.abs(Kk.boy - (P.egeL[kk] || 0)) <= 0.8) P.egeOk[kk] = true; boyaPanel(); return; }
    if (t.closest('[data-tv-kurut]')) { P.kuru = true; if (viewer && viewer.kon) P.D.kanallar.forEach(function (q, i) { viewer.kon(i, 'kagit'); }); boyaPanel(); return; }
    if (t.closest('[data-tv-guta]')) { var top = 0; P.D.kanallar.forEach(function (q, i) { top += DNVOX.gutaperka(P.D, i); }); P.doluluk = top / Math.max(1, P.D.kanallar.length); if (viewer) { viewer.ege(null); P.D.kanallar.forEach(function (q, i) { viewer.kon(i, 'guta'); }); viewer.yenile(); } C.toast('Kanallar gütaperkayla dolduruldu (%' + Math.round(P.doluluk * 100) + ').'); ilerle(); return; }
    /* çekim */
    if ((a = t.closest('[data-tv-davye]'))) { var dv = a.getAttribute('data-tv-davye'), dogru = P.fdi > 30 ? 'altmolar' : 'ustmolar'; if (dv !== dogru) { P.yanlisDavye = true; C.toast('Bu davye bu dişe uymaz: uç biçimi kök yapısına göre seçilir.'); return; } P.davyeOk = true; P.gevOk = false; if (viewer) viewer.davye(); boyaPanel(); return; }
    if (t.closest('[data-tv-cikar]')) { if ((P.gev || 0) < 100) { C.toast('Diş henüz yeterince gevşemedi.'); return; } var u0 = performance.now(); var k3 = function () { if (!viewer || !P) return; var u = Math.min(1, (performance.now() - u0) / 1400); viewer.cikar(u); if (u < 1) requestAnimationFrame(k3); else { P.cikti = true; viewer.soketTik(function () { if (P.adim === 4) { C.toast(P.kirik ? 'Soketde kırık kök ucu kaldı: radyografi ve cerrahi gerekir.' : 'Kökler tam, soket temiz.'); ilerle(); } }); boyaPanel(); } }; requestAnimationFrame(k3); return; }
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
        var kalan = DNVOX.ege(P.D, k, P.egeL[k], 0.3 + (P.egeNo[k] || 0) * 0.12); if (viewer) { viewer.ege(k, L, [15, 20, 25, 30][P.egeNo[k] || 0]); viewer.yenile(); }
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
    durum: function () { return P; }, sahne: function () { return viewer; }, eksik: function () { return P && !P.bitti ? eksikler().map(function (i) { return ADIM[P.p][i][0]; }) : []; },
    seviye: function () { if (!P) boya(); },
    ctx: function () {
      if (!P) return { sel: { key: 'dentis.tedavi', title: '3B tedavi · Klinik günü', la: 'Dentis Lab', rows: [], about: 'öğrenci 3B tedavi bölümünde (Klinik günü ya da serbest pratik).' }, chips: ['Dolguda katman neden 2 mm?'] };
      return { sel: { key: 'dentis.tedavi.' + P.p, title: ISLEM[P.p].ad + ' · ' + P.fdi, la: 'Dentis Lab', rows: [], about: 'öğrenci 3B ' + ISLEM[P.p].ad + ' yapıyor (diş ' + P.fdi + '), adım: ' + (ADIM[P.p][P.adim] ? ADIM[P.p][P.adim][1] : 'bitti') + '.' }, chips: [] };
    }
  };
})();
