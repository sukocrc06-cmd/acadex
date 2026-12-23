/* ==========================================================================
   ACADEX · PAKET SİSTEMİ (js/acadex-paketler.js) · 06.12.2026

   Çekirdek herkese açık; alan paketleri (Mimarlık, Hukuk, Mühendislik, Sağlık
   Bilimleri, Tıp, Medica eklentisi, Full Sağlık seti, Finans) üstüne eklenir.
   Ücretsiz/Lite/Premium yalnız çekirdeğin kotasıdır (user_plans, dokunulmadı).

   Tek kaynak: KATALOG (SQL'deki package_catalog + package_prices ile birebir;
   tests/paketler.js denetler). Landing (index.html) de aynı dosyayı yükler,
   paket kartlarını ve hareketli illüstrasyonları buradan çizer.

   Erişim: supabase RPC acadex_paketlerim() (20261206_paketler.sql). RPC yoksa
   ya da site_settings.paket_sistemi.enabled kapalıysa HİÇBİR ŞEY kilitlenmez.
   Görünürlük (07.12.2026): menüde ve MedLab'de yalnız öğrencinin SEÇTİĞİ paketlerin lab'ları
   görünür (profiles.secili_paketler, yoksa localStorage, yoksa bölüm önerisi; bölüm de yoksa hepsi).
   Erişimi olmayan paket de görünmez. Fiyatlar şimdilik gösterilmez: her yerde "yakında".
   MedLab lab'ları js/acadex-medlab.js → open() içinde acadexPaket.labAcik(k)
   ile sorulur. Acadia: paket başına mentor kimliği + başlangıç soruları,
   soruya bağlam önü (window.axAcadiaPrefix zinciri; sunucu değişmedi).
   Kendi stilini kendisi ekler. Test: tests/paketler.js
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document;
  if (W.acadexPaket) return;
  var lsafe = function (fn, fb) { try { return fn(); } catch (e) { return fb; } };
  var X = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var calm = !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------------- katalog ---------------- */
  var CEKIRDEK = [
    ['📄', 'Belgeler'], ['📚', 'Kaynakla Çalış'], ['🖥', 'Acadex Sunum'], ['🗓', 'Çalışma Planlayıcı'], ['🧪', 'Study Lab'],
    ['🃏', 'Bilgi Kartları'], ['🎯', 'Ölç · sınav salonu'], ['∑', 'Formulo'], ['✦', 'Acadia']
  ];
  /* moduller: side = yan menü li id'leri, lab = MedLab lab anahtarları (window.AX_MEDLABS), url = doğrudan sayfa önekleri */
  var KATALOG = [
    { code: 'mimarlik', ad: 'Mimarlık', kind: 'alan', ikon: '🏛', renk: '#2F6BFF', acik: '#E6EEFF', ay: 9900,
      oz: 'Çiz, modelle, jüriye çık: tasarım stüdyon tarayıcında.',
      icerik: ['Acadex CAD: 2B çizim, katman, ölçü', 'Atölye: proje dersleri ve CAD Akademi', 'Jüri provası ve eleştiri masası', 'Mimarlık terimleri bilgi kartları'],
      moduller: { side: ['side-cad'], lab: [], url: ['cad/'] },
      acadia: { ad: 'Acadia · Jüri', rol: 'stüdyo hocası gibi tasarımını eleştiren, çizim adımlarını gösteren mimarlık mentoru', sorular: ['Paftamda neyi eksik bırakmış olabilirim?', 'Jüride hangi sorular gelir?', 'Plan çizerken katmanları nasıl düzenlerim?'] } },
    /* Hukuk (08.12.2026): Acadex LexLab hukuk/ klasöründe (tasarım kaynağı acadex tasarım/hukuk), menü #side-hukuk */
    { code: 'hukuk', ad: 'Hukuk', kind: 'alan', ikon: '⚖️', renk: '#7A4B2A', acik: '#F6ECE3', ay: 8900,
      oz: 'Vaka çöz, dilekçe yaz, duruşmaya hazırlan.',
      icerik: ['Hukuk Fakültesi: 39 ders, animasyonlu ders anlatımı', 'Acadex Adliyesi: duruşma, dilekçe ve müvekkil simülasyonları', 'Adliye şehri: görev-yetki oyunu ve nöbet günü', 'HMGS hazırlık: soru bankası ve deneme sınavı', 'Usul masası: süre hesaplayıcı, kanun yolu, dilekçe örnekleri'],
      moduller: { side: ['side-hukuk'], lab: [], url: ['hukuk/'] },
      acadia: { ad: 'Acadia · Hukuk asistanı', rol: 'olayı hukuki niteleyen, ilgili kavramı ve gerekçeyi adım adım kuran hukuk mentoru (avukatlık hizmeti vermez)', sorular: ['Bu olayda hangi hukuki sorun var?', 'Dilekçemin gerekçe kısmını nasıl kurarım?', 'Bu kavramı örnek olayla anlat.'] } },
    { code: 'muhendislik', ad: 'Mühendislik', kind: 'alan', ikon: '⚙️', renk: '#0E7C86', acik: '#E1F4F5', ay: 8900,
      oz: 'Projeni kur, ekibinle çalış, formülü yaşa.',
      icerik: ['Sandbox: proje çalışma alanı', 'Ekip etkileşimi ve proje akışı', 'Formulo ileri: türetme ve uygulama', 'Proje sunumu şablonları'],
      moduller: { side: ['side-sandbox', 'side-sandbox-interaction'], lab: [], url: [] },
      acadia: { ad: 'Acadia · Proje mentoru', rol: 'mühendislik problemini adımlara bölen, formülü ve varsayımları denetleyen proje mentoru', sorular: ['Projemi hangi adımlara bölmeliyim?', 'Bu formülün varsayımları neler?', 'Hesabımda birim hatası var mı?'] } },
    { code: 'saglik', ad: 'Sağlık Bilimleri', kind: 'alan', ikon: '💊', renk: '#1E8A55', acik: '#E3F4EA', ay: 10900,
      oz: 'Hemşirelikten eczacılığa, bölümüne özel uygulama lab\'ları.',
      icerik: ['Hemşirelik Lab: vital, NEWS2, ilaç uygulama', 'Fizyo, Diyet, Odyoloji, DKT lab\'ları', 'Eczacılık Lab ve Farmakope', 'Dentis Lab: diş hekimliği kliniği', 'Cihaz Deposu'],
      moduller: { side: [], lab: ['hemsirelik', 'fizyo', 'diyet', 'odyoloji', 'dkt', 'eczacilik', 'farmakope', 'dentis', 'depo', 'zilli'], url: [] },
      acadia: { ad: 'Acadia · Klinik eğitmen', rol: 'uygulama adımlarını, doz hesabını ve hasta güvenliğini öğreten sağlık bilimleri eğitmeni (tanı ya da tedavi önerisi vermez)', sorular: ['Bu beceriyi adım adım anlat.', 'Doz hesabımı kontrol eder misin?', 'Bu vakada önceliğim ne olmalı?'] } },
    { code: 'tip', ad: 'Tıp', kind: 'alan', ikon: '🫀', renk: '#C8443D', acik: '#FBE6E4', ay: 12900,
      oz: '3B anatomiden ilaca, hekim gibi düşünmeyi öğren.',
      icerik: ['Anatomi Lab: 3B atlas ve kesitler', 'Farmakope: 365 çekirdek ilaç', 'Cihaz Deposu', 'Klinik akıl yürütme kartları'],
      moduller: { side: [], lab: ['anatomi', 'zilli', 'farmakope', 'depo'], url: [] },
      acadia: { ad: 'Acadia · Klinik mentor', rol: 'yapıyı, fizyolojiyi ve klinik ilişkiyi bağlayan, ayırıcı tanı düşünmeyi öğreten tıp mentoru (hasta için tıbbi tavsiye vermez)', sorular: ['Bu yapının klinik önemi ne?', 'Ayırıcı tanıyı nasıl düşünmeliyim?', 'Bu ilacın etki mekanizmasını anlat.'] } },
    { code: 'medica', ad: 'Medica Hastanesi', kind: 'eklenti', ikon: '🏥', renk: '#6B4FB3', acik: '#EEE8F8', ay: 7900, requires: ['tip', 'saglik'],
      oz: 'Eğitim hastanesi: servisler, vakalar, nöbet. Tıp ya da Sağlık paketine eklenir.',
      icerik: ['Acadex Medica: kat kat eğitim hastanesi', 'Bütün klinik vakalar', 'Lab\'lara hasta devri', 'Nöbet ve vizit senaryoları'],
      moduller: { side: [], lab: ['medica'], url: [] },
      acadia: { ad: 'Acadia · Vizit hekimi', rol: 'vakada öykü, muayene ve tetkik sırasını sorgulatan vizit hekimi (gerçek hastaya tavsiye vermez)', sorular: ['Bu hastada önce neyi sorgulamalıyım?', 'Hangi tetkiki neden isterim?', 'Vakayı bana sunar gibi özetle.'] } },
    { code: 'fullsaglik', ad: 'Full Sağlık', kind: 'set', ikon: '➕', renk: '#0D1838', acik: '#E9F0FB', ay: 24900, includes: ['tip', 'saglik', 'medica'],
      oz: 'Tıp + Sağlık Bilimleri + Medica bir arada, indirimli.',
      icerik: ['Bütün sağlık lab\'ları', 'Anatomi Lab ve Farmakope', 'Medica eğitim hastanesi', 'Tek fiyat, ayrı ayrı almaktan ucuz'],
      moduller: { side: [], lab: [], url: [] },
      acadia: { ad: 'Acadia · Sağlık ekibi', rol: 'tıp ve sağlık bilimleri arasında köprü kuran klinik eğitmen ekibi', sorular: ['Bu vakada ekip nasıl çalışır?', 'Bugün hangi lab\'da çalışmalıyım?', 'Bu konuyu farklı bölümlerden anlat.'] } },
    { code: 'finans', ad: 'Finans', kind: 'alan', ikon: '📈', renk: '#B9821F', acik: '#FBEBC9', ay: 8900, soon: true,
      oz: 'Borsa, banka, şirket, liman, holding: 3B finans şehri.',
      icerik: ['Borsa Akademisi: 40 animasyonlu ders', 'Terminal, VİOP ve zaman makinesi', 'Banka, şirket, liman ve holding senaryoları', 'Kariyer merkezi ve portföy'],
      moduller: { side: [], lab: [], url: ['finans/'] },
      acadia: { ad: 'Acadia · Finans analisti', rol: 'senaryodaki kararı oran, risk ve gerekçeyle tartıştıran finans mentoru (yatırım tavsiyesi vermez)', sorular: ['Bu kararın riski ne?', 'Bu oranı nasıl yorumlarım?', 'Kredi komitesinde neyi savunmalıyım?'] } }
  ];
  var BY = {}; KATALOG.forEach(function (p) { BY[p.code] = p; });
  var CEKIRDEK_ACADIA = { ad: 'Acadia · Çalışma koçu', rol: 'çalışma planı, özet ve sınav hazırlığında yardım eden çalışma koçu', sorular: ['Bugün neye çalışmalıyım?', 'Bu hafta için bir plan kur.', 'Zayıf olduğum konular neler?'] };

  /* bölüm → önerilen paketler (profiles.department İngilizce ad) */
  var ONERI = {
    'Medicine': ['fullsaglik', 'tip', 'medica'], 'Dentistry': ['saglik', 'medica'], 'Pharmacy': ['saglik', 'medica'], 'Nursing': ['saglik', 'medica'],
    'Midwifery': ['saglik', 'medica'], 'Nutrition and Dietetics': ['saglik'], 'Physiotherapy and Rehabilitation': ['saglik'], 'Audiology': ['saglik'], 'Speech and Language Therapy': ['saglik'],
    'Health Management': ['saglik', 'finans'], 'Architecture': ['mimarlik'], 'Interior Architecture': ['mimarlik'], 'Urban and Regional Planning': ['mimarlik'], 'Landscape Architecture': ['mimarlik'],
    'Civil Engineering': ['muhendislik', 'mimarlik'], 'Computer Engineering': ['muhendislik'], 'Software Engineering': ['muhendislik'], 'Industrial Engineering': ['muhendislik', 'finans'],
    'Electrical and Electronics Engineering': ['muhendislik'], 'Mechanical Engineering': ['muhendislik'],
    'Management Information Systems': ['finans'], 'Business Administration': ['finans'], 'International Trade and Business': ['finans'], 'Banking and Finance': ['finans'],
    'Economics': ['finans'], 'Public Finance': ['finans'], 'Accounting and Financial Management': ['finans'], 'Political Science and Public Administration': ['hukuk', 'finans']
  };

  /* ---------------- erişim (saf; test edilir) ---------------- */
  /* durum: {sistem, kaynak, paketler:[{code}]} → bu kodun modüllerine erişebilir mi */
  var sahipKume = function (durum) {
    var S = {}; ((durum && durum.paketler) || []).forEach(function (p) { var c = p && p.code; if (!c) return; S[c] = 1; var k = BY[c]; if (k && k.includes) k.includes.forEach(function (i) { S[i] = 1; }); });
    return S;
  };
  var kilitli = function (durum) { return !!(durum && durum.sistem); };
  var labPaketleri = function (k) { return KATALOG.filter(function (p) { return p.moduller.lab.indexOf(k) >= 0; }).map(function (p) { return p.code; }); };
  var sidePaketleri = function (id) { return KATALOG.filter(function (p) { return p.moduller.side.indexOf(id) >= 0; }).map(function (p) { return p.code; }); };
  var acikMi = function (durum, kodlar) { if (!kilitli(durum) || !kodlar.length) return true; var S = sahipKume(durum); return kodlar.some(function (c) { return S[c]; }); };
  var genislet = function (L) { var S = {}; (L || []).forEach(function (c) { S[c] = 1; var k = BY[c]; if (k && k.includes) k.includes.forEach(function (i) { S[i] = 1; }); }); return S; };
  /* görünür: pakete bağlı değilse hep; değilse erişim VE seçim (seçim null = henüz seçmedi, hepsi) */
  var gorunurSaf = function (durum, secim, kodlar) { if (!kodlar.length) return true; if (!acikMi(durum, kodlar)) return false; if (!secim) return true; var S = genislet(secim); return kodlar.some(function (c) { return S[c]; }); };
  var SK = 'acadexPaketSecim';
  var secimOku = function () {
    var p = lsafe(function () { return W.currentUserProfile; }, null);
    if (p && Array.isArray(p.secili_paketler)) return p.secili_paketler;
    var l = lsafe(function () { return JSON.parse(localStorage.getItem(SK)); }, null); if (Array.isArray(l)) return l;
    var o = p && ONERI[p.department]; return o ? [o[0]] : null;
  };

  /* ---------------- durum yükleme ---------------- */
  var durum = { sistem: false, kaynak: 'yukleniyor', paketler: [] }, hazir = false, dinle = [];
  var yukle = function () {
    if (!W.supabaseClient || !W.supabaseClient.rpc) { durum = { sistem: false, kaynak: 'yok', paketler: [] }; hazir = true; return Promise.resolve(durum); }
    return W.supabaseClient.rpc('acadex_paketlerim').then(function (r) {
      if (r && !r.error && r.data) durum = r.data; else durum = { sistem: false, kaynak: 'gecis', paketler: [] };
      hazir = true; dinle.forEach(function (f) { lsafe(function () { f(durum); }); }); return durum;
    }, function () { durum = { sistem: false, kaynak: 'gecis', paketler: [] }; hazir = true; return durum; });
  };

  /* ---------------- paket sahneleri (07.12.2026) ----------------
     MedLab kapakları gibi 864×352 sahne, kalın mürekkep çizgi; Acadia (yıldız) ve Hayri (kepli
     öğrenci) pakete göre kılıkta. Hareket yalnız CSS ile; dönen/kayan öğe hiçbir zaman transform
     özniteliği taşımaz (dıştaki <g transform> yerleştirir, içteki <g class> oynar). */
  var IK = '#0D1838', SW = 'stroke="' + IK + '" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"', SW3 = 'stroke="' + IK + '" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"';
  var sw3 = function (w) { return 'stroke="' + IK + '" stroke-width="' + w + '" stroke-linejoin="round" stroke-linecap="round"'; };
  var yer = function (x, y, s, ic) { return '<g transform="translate(' + x + ' ' + y + ')' + (s && s !== 1 ? ' scale(' + s + ')' : '') + '">' + ic + '</g>'; };
  var oy = function (cls, ic, gec) { return '<g class="' + cls + '"' + (gec ? ' style="animation-delay:' + gec + 's"' : '') + '>' + ic + '</g>'; };
  var STAR = 'M0 -50 C6 -18 18 -6 50 0 C18 6 6 18 0 50 C-6 18 -18 6 -50 0 C-18 -6 -6 -18 0 -50 Z';
  /* Acadia: yıldız gövde, göz kırpar; kılık: baret, cubbe, hemsire, hekim, takim, gozluk */
  var maskA = function (k, renk) {
    var f = renk || '#FFD86B', g = '';
    var goz = '<g class="pa-goz"><ellipse cx="-10" cy="-4" rx="6.5" ry="8" fill="#fff" ' + sw3(2.6) + '/><ellipse cx="10" cy="-4" rx="6.5" ry="8" fill="#fff" stroke="' + IK + '" stroke-width="2.6"/><circle cx="-9" cy="-3" r="3.6" fill="' + IK + '"/><circle cx="11" cy="-3" r="3.6" fill="' + IK + '"/><circle cx="-7.6" cy="-5" r="1.2" fill="#fff"/><circle cx="12.4" cy="-5" r="1.2" fill="#fff"/></g>';
    var yuz = '<ellipse cx="-17" cy="10" rx="6" ry="3.5" fill="#F29C94"/><ellipse cx="17" cy="10" rx="6" ry="3.5" fill="#F29C94"/>' + goz + '<path d="M-6 10 Q0 16 6 10" fill="none" stroke="' + IK + '" stroke-width="2.6" stroke-linecap="round"/>';
    if (k === 'cubbe') g = '<path d="M-26 22 Q0 40 26 22 L34 50 Q0 64 -34 50 Z" fill="#1F2533" ' + SW3 + '/><path d="M-10 26 L0 40 L10 26 L6 46 L0 50 L-6 46 Z" fill="#fff" ' + sw3(2) + '/>';
    if (k === 'takim') g = '<path d="M-22 18 L0 26 L22 18 L26 46 Q0 56 -26 46 Z" fill="#2F3B5C" ' + SW3 + '/><path d="M-4 24 L4 24 L6 44 L0 50 L-6 44 Z" fill="#C8443D" ' + sw3(2) + '/>';
    var bas = k === 'baret' ? '<path d="M-26 -38 C-26 -64 26 -64 26 -38 Z" fill="#FFC93C" ' + SW3 + '/><rect x="-32" y="-42" width="64" height="9" rx="4.5" fill="#F2A900" ' + SW3 + '/><path d="M0 -62 V-42" stroke="' + IK + '" stroke-width="2.5"/>'
      : k === 'hemsire' ? '<path d="M-20 -40 L-16 -60 L16 -60 L20 -40 Z" fill="#fff" ' + SW3 + '/><path d="M0 -56 V-44 M-6 -50 H6" stroke="#C8443D" stroke-width="3.5"/>'
      : k === 'hekim' ? '<path d="M-24 -30 C-24 -54 24 -54 24 -30" fill="none" stroke="' + IK + '" stroke-width="3.5"/><circle cx="0" cy="-50" r="11" fill="#D8E6EE" ' + SW3 + '/><circle cx="0" cy="-50" r="4" fill="#fff"/>'
      : k === 'cubbe' ? '<path d="M-24 -40 C-30 -66 30 -66 24 -40 C30 -30 34 -18 28 -8 M-24 -40 C-30 -30 -34 -18 -28 -8" fill="#F4F1EA" ' + SW3 + '/>'
      : k === 'gozluk' ? '' : '';
    var gz = (k === 'gozluk' || k === 'takim') ? '<circle cx="-10" cy="-4" r="10" fill="rgba(255,255,255,.15)" stroke="' + IK + '" stroke-width="2.6"/><circle cx="10" cy="-4" r="10" fill="rgba(255,255,255,.15)" stroke="' + IK + '" stroke-width="2.6"/><path d="M-1 -6 Q0 -8 1 -6" stroke="' + IK + '" stroke-width="2.4" fill="none"/>' : '';
    var steto = k === 'hekim' ? '<path d="M-17 12 C-20 30 -8 37 0 37 C8 37 20 30 17 12" fill="none" stroke="' + IK + '" stroke-width="2.8"/><circle cx="0" cy="44" r="6" fill="#C8D3DC" ' + sw3(2.4) + '/>' : '';
    return g + '<path d="' + STAR + '" fill="' + f + '" stroke="' + IK + '" stroke-width="3.6" stroke-linejoin="round"/>' + yuz + gz + steto + bas;
  };
  /* Hayri: ayakları (0,0)'da, boyu ~150; kılık: mimar, avukat, muhendis, hemsire, hekim, analist */
  var maskH = function (k, elSag, elSol) {
    var govde = { mimar: '#F28C28', avukat: '#1F2533', muhendis: '#2F6BFF', hemsire: '#2E9C86', hekim: '#FFFFFF', analist: '#2F3B5C' }[k] || '#2F6BFF';
    var s = '<path d="M-14 -40 L-16 -4 M14 -40 L16 -4" stroke="#1F2A44" stroke-width="12" stroke-linecap="round"/><ellipse cx="-19" cy="0" rx="12" ry="6" fill="#E8B53A" ' + sw3(2.5) + '/><ellipse cx="19" cy="0" rx="12" ry="6" fill="#E8B53A" stroke="' + IK + '" stroke-width="2.5"/>';
    s += '<path d="M-30 -42 C-32 -70 -26 -92 0 -94 C26 -92 32 -70 30 -42 Z" fill="' + govde + '" ' + SW + '/>';
    if (k === 'mimar') s += '<path d="M-28 -60 L28 -60 M-29 -50 L29 -50" stroke="#FFE27A" stroke-width="5"/>';
    if (k === 'avukat' || k === 'analist') s += '<path d="M-10 -93 L0 -78 L10 -93" fill="#fff" ' + sw3(2.5) + '/>' + (k === 'analist' ? '<path d="M-3 -82 L3 -82 L5 -60 L0 -54 L-5 -60 Z" fill="#C8443D" ' + sw3(2) + '/>' : '<path d="M-8 -90 L0 -84 L8 -90 L4 -76 L-4 -76 Z" fill="#fff" ' + sw3(2) + '/>');
    if (k === 'hekim') s += '<path d="M0 -94 V-44 M-14 -92 L0 -70 L14 -92" fill="none" ' + sw3(2.5) + '/><path d="M-12 -86 C-16 -66 -6 -60 2 -60 C10 -60 18 -66 14 -86" fill="none" stroke="' + IK + '" stroke-width="3"/><circle cx="2" cy="-56" r="5" fill="#C8D3DC" stroke="' + IK + '" stroke-width="2.4"/><rect x="12" y="-74" width="10" height="12" rx="2" fill="#E9F0FB" stroke="' + IK + '" stroke-width="2"/>';
    if (k === 'hemsire') s += '<path d="M-10 -93 L0 -84 L10 -93" fill="none" stroke="#fff" stroke-width="4"/><rect x="10" y="-76" width="12" height="10" rx="2" fill="#fff" stroke="' + IK + '" stroke-width="2"/>';
    s += (elSol || '<path d="M-28 -84 C-40 -70 -42 -56 -40 -46" fill="none" stroke="' + govde + '" stroke-width="13" stroke-linecap="round"/><circle cx="-40" cy="-42" r="7" fill="#F2C7A1" stroke="' + IK + '" stroke-width="2.5"/>');
    s += (elSag || '<path d="M28 -84 C40 -70 42 -56 40 -46" fill="none" stroke="' + govde + '" stroke-width="13" stroke-linecap="round"/><circle cx="40" cy="-42" r="7" fill="#F2C7A1" stroke="' + IK + '" stroke-width="2.5"/>');
    s += '<rect x="-7" y="-102" width="14" height="10" fill="#F2C7A1"/><circle cx="0" cy="-122" r="24" fill="#F2C7A1" ' + sw3(4) + '/>';
    s += '<path d="M-24 -126 C-26 -142 -12 -150 2 -149 C16 -148 25 -140 24 -126 C18 -134 8 -136 -2 -133 C-10 -131 -18 -130 -24 -126 Z" fill="#2A2F45"/>';
    s += '<g class="pa-goz"><ellipse cx="-8" cy="-120" rx="5" ry="5.6" fill="#fff" stroke="' + IK + '" stroke-width="2"/><ellipse cx="9" cy="-120" rx="5" ry="5.6" fill="#fff" stroke="' + IK + '" stroke-width="2"/><circle cx="-7.4" cy="-118.6" r="2.6" fill="' + IK + '"/><circle cx="9.6" cy="-118.6" r="2.6" fill="' + IK + '"/></g>';
    s += '<ellipse cx="-14" cy="-110" rx="4.5" ry="2.6" fill="#F29C94"/><ellipse cx="15" cy="-110" rx="4.5" ry="2.6" fill="#F29C94"/><path d="M-5 -108 q5 5 10 0" fill="none" stroke="#7A3B2E" stroke-width="2.4" stroke-linecap="round"/>';
    var bas = k === 'mimar' || k === 'muhendis' ? '<path d="M-26 -134 C-26 -162 26 -162 26 -134 Z" fill="' + (k === 'mimar' ? '#FFC93C' : '#FF8A3D') + '" ' + sw3(4) + '/><rect x="-32" y="-138" width="64" height="9" rx="4.5" fill="' + (k === 'mimar' ? '#F2A900' : '#E36A1E') + '" ' + sw3(3) + '/>'
      : k === 'hemsire' ? '<path d="M-20 -138 L-16 -158 L16 -158 L20 -138 Z" fill="#fff" ' + SW3 + '/><path d="M0 -154 V-142 M-6 -148 H6" stroke="#C8443D" stroke-width="3.5"/>'
      : k === 'hekim' ? '<path d="M-24 -132 C-24 -152 24 -152 24 -132" fill="none" stroke="' + IK + '" stroke-width="3"/><circle cx="-14" cy="-146" r="9" fill="#D8E6EE" stroke="' + IK + '" stroke-width="3"/>'
      : k === 'avukat' ? '' : k === 'analist' ? '' : '<path d="M-28 -142 L0 -152 L28 -142 L0 -132 Z" fill="' + IK + '"/><circle cx="0" cy="-143" r="2.4" fill="#E8B53A"/>';
    return s + bas;
  };
  var gok = function (a, b) { return '<rect width="864" height="352" fill="' + a + '"/><path d="M0 300 H864" stroke="' + (b || '#D9DFEA') + '" stroke-width="3"/>'; };
  var bulut = function (x, y, s) { return yer(x, y, s, oy('pa-kay', '<path d="M0 20 C-18 20 -18 0 -2 0 C0 -14 22 -16 28 -4 C40 -10 54 0 48 14 C58 18 54 30 44 28 H0 Z" fill="#fff" stroke="#C9D3E6" stroke-width="3"/>')); };
  var parlak = function (x, y, gec) { return yer(x, y, 1, oy('pa-yan', '<path d="M0 -10 L3 -3 L10 0 L3 3 L0 10 L-3 3 L-10 0 L-3 -3 Z" fill="#FFC93C" ' + sw3(2) + '/>', gec)); };

  var SAHNE = {
    mimarlik: function () {
      var kat = ''; for (var i = 0; i < 5; i++) kat += oy('pa-kat', '<rect x="596" y="' + (264 - i * 34) + '" width="120" height="34" fill="' + (i % 2 ? '#E6EEFF' : '#fff') + '" ' + SW3 + '/>' + [0, 1, 2].map(function (j) { return '<rect x="' + (608 + j * 36) + '" y="' + (272 - i * 34) + '" width="22" height="16" fill="#FBEBC9" stroke="' + IK + '" stroke-width="2"/>'; }).join(''), i * 0.5);
      return gok('#EAF0FF') + bulut(90, 40, 1) + bulut(420, 24, .8) +
        /* vinç */ '<path d="M770 300 V60 M770 70 H560 M770 70 L740 100 M770 100 L800 70" fill="none" ' + SW + '/>' + yer(640, 70, 1, oy('pa-sal', '<path d="M0 0 V60" stroke="' + IK + '" stroke-width="3"/><path d="M-8 60 H8 L0 74 Z" fill="#FFC93C" ' + SW3 + '/>')) + kat +
        /* çizim masası */ '<path d="M140 300 L170 200 M300 300 L270 200" ' + SW + '/><path d="M110 200 L330 160 L340 196 L120 236 Z" fill="#fff" ' + SW + '/>' +
        '<g transform="matrix(1 -.18 0 1 0 40)"><path class="pa-ciz" pathLength="1" d="M150 214 L190 160 L240 196 L290 168 M180 200 V178 H210 V196 M250 186 V170 H274 V182" fill="none" stroke="#2F6BFF" stroke-width="4"/></g>' +
        yer(380, 300, 1.15, maskH('mimar', '<g class="pa-yaz"><path d="M28 -84 C20 -76 4 -72 -8 -78" fill="none" stroke="#F28C28" stroke-width="13" stroke-linecap="round"/><circle cx="-10" cy="-79" r="7" fill="#F2C7A1" stroke="' + IK + '" stroke-width="2.5"/><path d="M-12 -82 L-34 -96" stroke="#C8443D" stroke-width="5" stroke-linecap="round"/></g>', '<path d="M-28 -84 C-40 -70 -42 -56 -40 -46" fill="none" stroke="#F28C28" stroke-width="13" stroke-linecap="round"/><rect x="-60" y="-56" width="40" height="12" rx="6" fill="#9CC1E0" stroke="' + IK + '" stroke-width="2.5" transform="rotate(-20 -40 -50)"/><circle cx="-40" cy="-46" r="7" fill="#F2C7A1" stroke="' + IK + '" stroke-width="2.5"/>')) +
        yer(500, 120, .9, oy('pa-zip', maskA('baret') + '<path d="M40 10 L74 -26 M58 -34 L84 -10" stroke="' + IK + '" stroke-width="5" stroke-linecap="round"/>')) + parlak(470, 60, 0) + parlak(540, 200, .8);
    },
    hukuk: function () {
      return gok('#F6ECE3', '#E2D2C0') + '<rect x="0" y="0" width="864" height="40" fill="#E9D9C6"/>' + [100, 260, 600, 760].map(function (x) { return '<rect x="' + (x - 14) + '" y="40" width="28" height="260" fill="#F4E7D6" ' + SW3 + '/>'; }).join('') +
        /* kürsü */ '<path d="M440 300 V170 H780 V300" fill="#8A5A36" ' + SW + '/><rect x="430" y="160" width="360" height="22" rx="4" fill="#A26B40" ' + SW + '/><circle cx="610" cy="234" r="28" fill="#E8B53A" ' + SW3 + '/><path d="M610 218 V250 M594 226 H626 M594 226 L588 240 H600 Z M626 226 L620 240 H632 Z" stroke="' + IK + '" stroke-width="3" fill="none" stroke-linejoin="round"/>' +
        yer(600, 120, 1, oy('pa-zip', maskA('cubbe', '#FFD86B'))) +
        yer(700, 158, 1, oy('pa-tokmak', '<rect x="-8" y="-40" width="40" height="18" rx="5" fill="#7A4B2A" ' + SW3 + '/><path d="M12 -22 L12 0" stroke="' + IK + '" stroke-width="6" stroke-linecap="round"/>')) +
        /* terazi */ '<path d="M520 160 V100" ' + SW + '/>' + yer(520, 100, 1, oy('pa-terazi', '<path d="M-44 0 H44" ' + SW + '/><path d="M-40 0 L-54 30 H-26 Z M40 0 L26 30 H54 Z" fill="#F6ECE3" ' + SW3 + '/>')) +
        /* avukat kürsüsü */ '<path d="M150 300 L170 210 H290 L310 300 Z" fill="#A26B40" ' + SW + '/>' +
        yer(230, 300, 1.1, maskH('avukat', '<g class="pa-isaret"><path d="M28 -84 C44 -96 56 -110 62 -124" fill="none" stroke="#1F2533" stroke-width="13" stroke-linecap="round"/><circle cx="64" cy="-128" r="7" fill="#F2C7A1" stroke="' + IK + '" stroke-width="2.5"/></g>')) +
        [0, 1, 2].map(function (i) { return yer(330 + i * 26, 90 + i * 14, 1, oy('pa-ucan', '<path d="M0 0 H26 L32 6 V40 H0 Z" fill="#fff" ' + sw3(2.5) + '/><path d="M6 14 H24 M6 22 H24 M6 30 H18" stroke="#B9AE98" stroke-width="2.5"/>', i * 1.1)); }).join('') +
        yer(380, 50, 1, oy('pa-yan', '<text x="0" y="0" font-size="34" font-weight="800" fill="#7A4B2A" font-family="Georgia,serif">§</text>'));
    },
    muhendislik: function () {
      var cark = function (r, dis, f) { var p = ''; for (var i = 0; i < dis; i++) { var a = i / dis * Math.PI * 2; p += '<rect x="-7" y="' + (-r - 12) + '" width="14" height="16" rx="3" fill="' + f + '" stroke="' + IK + '" stroke-width="3.5" transform="rotate(' + (a * 180 / Math.PI).toFixed(1) + ')"/>'; } return p + '<circle r="' + r + '" fill="' + f + '" ' + SW + '/><circle r="' + (r * .35) + '" fill="#fff" ' + SW3 + '/>'; };
      return gok('#E1F4F5', '#C3E2E4') + '<rect x="40" y="40" width="300" height="190" rx="14" fill="#123A45" ' + SW + '/>' +
        '<path class="pa-ciz pa-tekrar" pathLength="1" d="M60 140 Q90 70 120 140 T180 140 T240 140 T300 140 T320 140" fill="none" stroke="#7CF2C8" stroke-width="4"/><path d="M60 180 H320" stroke="#2C6E7A" stroke-width="2"/>' +
        [0, 1, 2, 3, 4].map(function (i) { return '<circle class="pa-yan" style="animation-delay:' + i * .3 + 's" cx="' + (80 + i * 50) + '" cy="206" r="7" fill="' + ['#FFC93C', '#7CF2C8', '#FF8A80', '#7CF2C8', '#FFC93C'][i] + '"/>'; }).join('') +
        yer(640, 140, 1, oy('pa-don', cark(56, 10, '#0E7C86'))) + yer(752, 214, 1, oy('pa-don-ters', cark(36, 8, '#FFC93C'))) + yer(560, 250, 1, oy('pa-don-ters', cark(28, 7, '#fff'))) +
        yer(440, 300, 1.15, maskH('muhendis', '<g class="pa-anahtar"><path d="M28 -84 C40 -76 48 -66 50 -56" fill="none" stroke="#2F6BFF" stroke-width="13" stroke-linecap="round"/><circle cx="50" cy="-52" r="7" fill="#F2C7A1" stroke="' + IK + '" stroke-width="2.5"/><path d="M50 -52 L84 -86" stroke="#8A97AE" stroke-width="7" stroke-linecap="round"/><path d="M84 -86 m-8 -6 a10 10 0 1 0 14 0" fill="none" stroke="#8A97AE" stroke-width="6"/></g>')) +
        yer(250, 280, .8, oy('pa-zip', maskA('gozluk', '#93E4C4')));
    },
    saglik: function () {
      var ik = ['<rect x="-11" y="-5" width="22" height="10" rx="5" fill="#FF8A80" stroke="' + IK + '" stroke-width="2.4"/><path d="M0 -5 V5" stroke="' + IK + '" stroke-width="2.4"/>', '<path d="M-4 -10 H4 V-4 H10 V4 H4 V10 H-4 V4 H-10 V-4 H-4 Z" fill="#3FD08A" stroke="' + IK + '" stroke-width="2.2"/>', '<path d="M0 -11 C6 -3 8 1 8 4 A8 8 0 0 1 -8 4 C-8 1 -6 -3 0 -11 Z" fill="#5AB0F0" stroke="' + IK + '" stroke-width="2.2"/>', '<path d="M-8 -8 C-12 -2 -9 8 -4 10 C-2 6 2 6 4 10 C9 8 12 -2 8 -8 C4 -11 -4 -11 -8 -8 Z" fill="#fff" stroke="' + IK + '" stroke-width="2.2"/>', '<path d="M0 -6 C-2 -10 -9 -10 -9 -3 C-9 3 0 8 0 10 C0 8 9 3 9 -3 C9 -10 2 -10 0 -6 Z" fill="#C8443D" stroke="' + IK + '" stroke-width="2.2"/>'];
      return gok('#E3F4EA', '#C7E6D3') + '<rect x="520" y="54" width="260" height="150" rx="14" fill="#0F2B22" ' + SW + '/><path class="pa-ciz pa-tekrar" pathLength="1" d="M540 130 H600 L614 96 L630 164 L646 70 L662 150 L676 130 H760" fill="none" stroke="#5CF0A0" stroke-width="4"/><text x="548" y="186" fill="#5CF0A0" font-family="monospace" font-size="18">72 bpm · SpO₂ 98</text><path d="M650 204 V300" ' + SW + '/>' +
        /* serum */ '<path d="M440 40 V300" stroke="#8A97AE" stroke-width="5"/><path d="M420 40 H460" ' + SW3 + '/><rect x="418" y="54" width="44" height="64" rx="12" fill="#E9F4FF" ' + SW3 + '/><rect x="422" y="80" width="36" height="34" rx="9" fill="#BFE3FF"/><path d="M440 118 V140" stroke="' + IK + '" stroke-width="3"/>' + oy('pa-damla', '<path d="M440 146 q-5 8 0 12 q5 -4 0 -12 Z" fill="#5AB0F0" stroke="' + IK + '" stroke-width="1.5"/>') +
        yer(300, 300, 1.15, maskH('hemsire')) + yer(140, 180, 1, oy('pa-zip', maskA('hemsire', '#FFC59E') + '<rect x="40" y="0" width="30" height="38" rx="4" fill="#fff" ' + sw3(2.5) + '/><path d="M46 12 H64 M46 20 H64 M46 28 H58" stroke="#1E8A55" stroke-width="2.5"/>')) +
        yer(300, 52, 1, oy('pa-yorunge', ik.map(function (x, i) { return yer(-104 + i * 52, 0, 1, oy('pa-zip', '<circle r="19" fill="#fff" ' + sw3(2.8) + '/>' + x, i * .35)); }).join('')));
    },
    tip: function () {
      return gok('#FBE6E4', '#F0CFCB') + '<rect x="60" y="50" width="220" height="170" rx="10" fill="#1B2433" ' + SW + '/><g opacity=".9" stroke="#DCE6F2" stroke-width="5" fill="none" stroke-linecap="round"><path d="M170 72 V200"/><path d="M168 96 C130 92 110 108 104 128 M172 96 C210 92 230 108 236 128 M168 120 C134 118 116 132 112 152 M172 120 C206 118 224 132 228 152 M168 144 C140 144 126 156 122 174 M172 144 C200 144 214 156 218 174"/></g>' + oy('pa-tara', '<rect x="66" y="56" width="208" height="12" fill="#7CF2FF" opacity=".55"/>') +
        /* kalp vitrini */ '<ellipse cx="645" cy="170" rx="92" ry="78" fill="#fff" opacity=".55"/><path d="M600 300 L614 236 H676 L690 300 Z" fill="#fff" ' + SW + '/><rect x="590" y="224" width="110" height="16" rx="6" fill="#E9F0FB" ' + SW + '/>' +
        yer(645, 170, 1, oy('pa-kalp', '<path d="M0 50 C-44 22 -60 -4 -46 -26 C-34 -44 -10 -40 0 -20 C10 -40 34 -44 46 -26 C60 -4 44 22 0 50 Z" fill="#C8443D" ' + SW + '/><path d="M-14 -24 C-12 -8 -4 2 0 8 M18 -30 C12 -14 6 -2 0 8" stroke="#FBE6E4" stroke-width="4" fill="none"/><path d="M-6 -40 C-8 -60 0 -70 10 -72 M8 -42 C10 -58 22 -64 32 -62" stroke="' + IK + '" stroke-width="5" fill="none" stroke-linecap="round"/>')) +
        '<path class="pa-ciz pa-tekrar" pathLength="1" d="M300 270 H380 L392 248 L404 292 L416 236 L428 270 H520" fill="none" stroke="#C8443D" stroke-width="4"/>' +
        yer(420, 300, 1.2, maskH('hekim', '<g class="pa-isaret"><path d="M28 -84 C44 -96 56 -110 62 -124" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"/><circle cx="64" cy="-128" r="7" fill="#F2C7A1" stroke="' + IK + '" stroke-width="2.5"/></g>')) +
        yer(330, 90, .85, oy('pa-zip', maskA('hekim', '#FFB8D6')));
    },
    medica: function () {
      var pen = ''; for (var r = 0; r < 4; r++) for (var c = 0; c < 6; c++) pen += '<rect class="pa-pencere" style="animation-delay:' + ((r * 6 + c) * .27).toFixed(2) + 's" x="' + (300 + c * 46) + '" y="' + (96 + r * 40) + '" width="28" height="22" rx="3" fill="#FBEBC9" stroke="' + IK + '" stroke-width="2.5"/>';
      return gok('#EEE8F8', '#D8CEEA') + bulut(80, 50, .9) + bulut(700, 30, 1) + '<rect x="280" y="70" width="300" height="230" fill="#fff" ' + SW + '/><rect x="390" y="22" width="80" height="56" rx="6" fill="#6B4FB3" ' + SW + '/><path d="M430 34 V66 M414 50 H446" stroke="#fff" stroke-width="7"/>' + pen +
        '<rect x="400" y="250" width="60" height="50" fill="#BFE3FF" ' + SW3 + '/><path d="M430 250 V300" stroke="' + IK + '" stroke-width="3"/>' +
        yer(0, 0, 1, oy('pa-ambulans', '<g transform="translate(0 246)"><rect x="0" y="0" width="120" height="46" rx="8" fill="#fff" ' + SW + '/><path d="M120 12 H146 L160 30 V46 H120 Z" fill="#fff" ' + SW + '/><path d="M128 16 H142 L150 28 H128 Z" fill="#BFE3FF" stroke="' + IK + '" stroke-width="2.5"/><path d="M44 14 V36 M33 25 H55" stroke="#C8443D" stroke-width="6"/><circle cx="30" cy="48" r="11" fill="' + IK + '"/><circle cx="130" cy="48" r="11" fill="' + IK + '"/><rect x="66" y="-10" width="22" height="10" rx="3" fill="#C8443D" class="pa-yan" ' + sw3(2) + '/></g>')) +
        yer(640, 300, 1.1, maskH('hekim', '<g class="pa-sallan"><path d="M28 -84 C44 -96 56 -110 62 -124" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round"/><circle cx="64" cy="-128" r="7" fill="#F2C7A1" stroke="' + IK + '" stroke-width="2.5"/></g>')) +
        yer(790, 150, .85, oy('pa-zip', maskA('hekim', '#C9B8FF')));
    },
    fullsaglik: function () {
      return gok('#E9F0FB', '#CFDCF0') + '<rect x="330" y="60" width="200" height="240" fill="#fff" ' + SW + '/><rect x="400" y="24" width="60" height="44" rx="6" fill="#6B4FB3" ' + SW + '/><path d="M430 32 V60 M416 46 H444" stroke="#fff" stroke-width="6"/>' +
        [0, 1, 2].map(function (r) { return [0, 1, 2].map(function (c) { return '<rect class="pa-pencere" style="animation-delay:' + ((r * 3 + c) * .4) + 's" x="' + (352 + c * 56) + '" y="' + (90 + r * 50) + '" width="36" height="28" rx="3" fill="#FBEBC9" stroke="' + IK + '" stroke-width="2.5"/>'; }).join(''); }).join('') +
        yer(430, 240, .55, oy('pa-kalp', '<path d="M0 50 C-44 22 -60 -4 -46 -26 C-34 -44 -10 -40 0 -20 C10 -40 34 -44 46 -26 C60 -4 44 22 0 50 Z" fill="#C8443D" ' + SW + '/>')) +
        yer(220, 300, 1.15, maskH('hekim', null, null)) + yer(640, 300, 1.15, maskH('hemsire')) +
        yer(120, 130, .8, oy('pa-zip', maskA('hemsire', '#FFC59E'))) + yer(750, 120, .8, oy('pa-zip', maskA('hekim', '#9CCBFF'), .6)) + parlak(300, 60, 0) + parlak(580, 70, .7) + parlak(430, 320, 1.2);
    },
    finans: function () {
      var mum = [[0, 180, 150, 196, 140], [1, 150, 160, 170, 130], [2, 160, 120, 166, 110], [3, 120, 128, 140, 104], [4, 128, 90, 132, 80], [5, 90, 70, 98, 60]].map(function (m) { var x = 480 + m[0] * 36, up = m[2] < m[1]; return oy('pa-mum', '<path d="M' + x + ' ' + m[4] + ' V' + m[3] + '" stroke="#DCE6F2" stroke-width="3"/><rect x="' + (x - 9) + '" y="' + Math.min(m[1], m[2]) + '" width="18" height="' + Math.abs(m[2] - m[1]) + '" fill="' + (up ? '#3FD08A' : '#FF7A70') + '" stroke="#DCE6F2" stroke-width="2"/>', m[0] * .25); }).join('');
      var bina = [[30, 120], [90, 180], [150, 140], [210, 210], [270, 160]].map(function (b) { return '<rect x="' + b[0] + '" y="' + (300 - b[1]) + '" width="54" height="' + b[1] + '" fill="#FBEBC9" ' + SW3 + '/>'; }).join('');
      return gok('#FBF3DF', '#EADBB6') + bina + '<rect x="450" y="40" width="260" height="180" rx="14" fill="#14223F" ' + SW + '/>' + mum + '<path class="pa-ciz" pathLength="1" d="M470 190 L520 160 L560 170 L600 120 L640 110 L690 70" fill="none" stroke="#FFC93C" stroke-width="4"/><path d="M580 220 V300" ' + SW + '/>' +
        yer(380, 300, 1.15, maskH('analist', '<g class="pa-yaz"><path d="M28 -84 C24 -70 12 -62 -2 -62" fill="none" stroke="#2F3B5C" stroke-width="13" stroke-linecap="round"/><rect x="-26" y="-84" width="34" height="46" rx="5" fill="#14223F" stroke="' + IK + '" stroke-width="3"/><path d="M-20 -50 L-12 -60 L-4 -56 L4 -72" stroke="#3FD08A" stroke-width="3" fill="none"/></g>')) +
        yer(790, 110, .9, oy('pa-zip', maskA('takim') + '<rect x="36" y="20" width="40" height="30" rx="4" fill="#7A4B2A" ' + SW3 + '/><path d="M48 20 V14 H64 V20" fill="none" stroke="' + IK + '" stroke-width="3"/>')) +
        [0, 1, 2].map(function (i) { return yer(756 + i * 18, 262, 1, oy('pa-para', '<circle r="12" fill="#E8B53A" ' + sw3(2.5) + '/><text y="5" text-anchor="middle" font-size="13" font-weight="800" fill="' + IK + '">₺</text>', i * .7)); }).join('') +
        '<path d="M740 292 L742 300 M808 292 L806 300" ' + SW + '/><ellipse cx="775" cy="282" rx="42" ry="22" fill="#FFB8D6" ' + SW + '/><ellipse cx="814" cy="282" rx="8" ry="10" fill="#FF9CC6" ' + sw3(3) + '/><circle cx="796" cy="274" r="3" fill="' + IK + '"/><rect x="766" y="262" width="20" height="5" rx="2" fill="' + IK + '"/>';
    }
  };
  var illu = function (code, cls) { var f = SAHNE[code]; return '<svg class="pk-illu pk-sahne ' + (cls || '') + '" viewBox="0 0 864 352" role="img" aria-label="' + X((BY[code] || {}).ad || '') + ' paketi: Acadia ve Hayri iş başında">' + (f ? f() : '') + '</svg>'; };
  var fiyat = function (kurus) { return Math.round(kurus / 100).toLocaleString('tr-TR') + ' TL'; };

  /* ---------------- stil ---------------- */
  var CSS = [
    '.pk-illu{display:block;width:100%;height:auto;overflow:hidden}',
    '.pk-illu .pk-ciz{stroke-dasharray:1;stroke-dashoffset:1;animation:pkCiz 2.4s cubic-bezier(.2,.7,.2,1) .2s forwards}',
    '.pk-illu .pk-ciz.pk-tekrar{animation:pkCiz 2.6s linear infinite}',
    '@keyframes pkCiz{to{stroke-dashoffset:0}}',
    '.pk-illu .pk-pergel{transform-box:fill-box;transform-origin:50% 0;animation:pkSal 3s ease-in-out infinite}',
    '.pk-illu .pk-terazi{transform-box:view-box;transform-origin:120px 46px;animation:pkSal 3.2s ease-in-out infinite}',
    '@keyframes pkSal{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(7deg)}}',
    '.pk-illu .pk-tokmak{transform-box:view-box;transform-origin:188px 138px;animation:pkVur 2.4s ease-in-out infinite}',
    '@keyframes pkVur{0%,70%,100%{transform:rotate(0)}80%{transform:rotate(-26deg)}88%{transform:rotate(4deg)}}',
    '.pk-illu .pk-cark1{transform-box:fill-box;transform-origin:center;animation:pkDon 6s linear infinite}',
    '.pk-illu .pk-cark2{transform-box:fill-box;transform-origin:center;animation:pkDon 4s linear infinite reverse}',
    '.pk-illu .pk-halka{transform-box:fill-box;transform-origin:center;animation:pkDon 14s linear infinite}',
    '@keyframes pkDon{to{transform:rotate(360deg)}}',
    '.pk-illu .pk-kapsul{transform-box:fill-box;transform-origin:center;animation:pkSuz 2.6s ease-in-out infinite}',
    '@keyframes pkSuz{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}',
    '.pk-illu .pk-kalp{transform-box:fill-box;transform-origin:center;animation:pkKalp 1.1s ease-in-out infinite}',
    '@keyframes pkKalp{0%,100%{transform:scale(1)}15%{transform:scale(1.08)}30%{transform:scale(.98)}45%{transform:scale(1.05)}}',
    '.pk-illu .pk-pencere{animation:pkYan 4s steps(1) infinite}',
    '@keyframes pkYan{0%,60%{fill:#FBEBC9}61%,100%{fill:#fff}}',
    '.pk-illu .pk-ambulans{animation:pkSur 5s cubic-bezier(.4,0,.2,1) infinite}',
    '@keyframes pkSur{0%{transform:translateX(-60px)}55%,100%{transform:translateX(196px)}}',
    '.pk-illu .pk-bar{transform-box:fill-box;transform-origin:bottom;animation:pkBuy .9s cubic-bezier(.3,1.4,.5,1) both}',
    '@keyframes pkBuy{from{transform:scaleY(0)}}',
    '@media (prefers-reduced-motion:reduce){.pk-illu *{animation:none!important}.pk-illu .pk-ciz{stroke-dashoffset:0}}',
    /* sahne hareketleri (pa-*) */
    '.pk-sahne{border-radius:inherit}',
    '.pk-sahne .pa-goz{transform-box:fill-box;transform-origin:center;animation:paGoz 4.6s infinite}',
    '@keyframes paGoz{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}',
    '.pk-sahne .pa-zip{animation:paZip 3.2s ease-in-out infinite}',
    '@keyframes paZip{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}',
    '.pk-sahne .pa-kay{animation:paKay 14s ease-in-out infinite alternate}',
    '@keyframes paKay{to{transform:translateX(40px)}}',
    '.pk-sahne .pa-yan{animation:paYan 2.2s ease-in-out infinite}',
    '@keyframes paYan{0%,100%{opacity:1}50%{opacity:.25}}',
    '.pk-sahne .pa-kat{animation:paKat 6s cubic-bezier(.3,1.3,.5,1) infinite both}',
    '@keyframes paKat{0%{opacity:0;transform:translateY(-30px)}12%,88%{opacity:1;transform:none}100%{opacity:0}}',
    '.pk-sahne .pa-sal,.pk-sahne .pa-terazi{transform-box:fill-box;transform-origin:50% 0;animation:paSal 3.4s ease-in-out infinite}',
    '@keyframes paSal{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(6deg)}}',
    '.pk-sahne .pa-ciz{stroke-dasharray:1;stroke-dashoffset:1;animation:paCiz 3s cubic-bezier(.2,.7,.2,1) .3s forwards}',
    '.pk-sahne .pa-ciz.pa-tekrar{animation:paCiz 2.8s linear infinite}',
    '@keyframes paCiz{to{stroke-dashoffset:0}}',
    '.pk-sahne .pa-yaz{transform-box:fill-box;transform-origin:100% 0;animation:paYaz 1.6s ease-in-out infinite}',
    '@keyframes paYaz{0%,100%{transform:rotate(0)}50%{transform:rotate(-8deg) translateX(-4px)}}',
    '.pk-sahne .pa-tokmak{transform-box:fill-box;transform-origin:30% 100%;animation:paVur 2.4s ease-in-out infinite}',
    '@keyframes paVur{0%,65%,100%{transform:rotate(0)}78%{transform:rotate(-34deg)}86%{transform:rotate(6deg)}}',
    '.pk-sahne .pa-isaret,.pk-sahne .pa-sallan,.pk-sahne .pa-anahtar{transform-box:fill-box;transform-origin:0 100%;animation:paEl 2s ease-in-out infinite}',
    '@keyframes paEl{0%,100%{transform:rotate(0)}50%{transform:rotate(-14deg)}}',
    '.pk-sahne .pa-ucan{animation:paUc 3.3s ease-in-out infinite}',
    '@keyframes paUc{0%,100%{transform:translate(0,0) rotate(0)}50%{transform:translate(8px,-12px) rotate(4deg)}}',
    '.pk-sahne .pa-don,.pk-sahne .pa-don-ters{transform-box:fill-box;transform-origin:center;animation:paDon 8s linear infinite}',
    '.pk-sahne .pa-don-ters{animation-duration:5.4s;animation-direction:reverse}',
    '@keyframes paDon{to{transform:rotate(360deg)}}',
    '.pk-sahne .pa-damla{animation:paDamla 1.6s ease-in infinite}',
    '@keyframes paDamla{0%{opacity:0;transform:translateY(-6px)}20%{opacity:1}100%{opacity:0;transform:translateY(40px)}}',
    '.pk-sahne .pa-tara{animation:paTara 2.6s ease-in-out infinite alternate}',
    '@keyframes paTara{to{transform:translateY(146px)}}',
    '.pk-sahne .pa-kalp{transform-box:fill-box;transform-origin:center;animation:paKalp 1.1s ease-in-out infinite}',
    '@keyframes paKalp{0%,100%{transform:scale(1)}15%{transform:scale(1.1)}30%{transform:scale(.97)}45%{transform:scale(1.06)}}',
    '.pk-sahne .pa-pencere{animation:paPen 5s steps(1) infinite}',
    '@keyframes paPen{0%,55%{fill:#FBEBC9}56%,100%{fill:#fff}}',
    '.pk-sahne .pa-ambulans{animation:paSur 6s cubic-bezier(.45,0,.2,1) infinite}',
    '@keyframes paSur{0%{transform:translateX(-180px)}50%,62%{transform:translateX(220px)}100%{transform:translateX(900px)}}',
    '.pk-sahne .pa-mum{transform-box:fill-box;transform-origin:bottom;animation:paMum 4s cubic-bezier(.3,1.4,.5,1) infinite both}',
    '@keyframes paMum{0%{transform:scaleY(0)}18%,90%{transform:scaleY(1)}100%{transform:scaleY(1)}}',
    '.pk-sahne .pa-para{animation:paPara 2.1s cubic-bezier(.3,.7,.4,1) infinite}',
    '@keyframes paPara{0%,100%{transform:translateY(0)}40%{transform:translateY(-34px)}}',
    '.pk-sahne.pk-dur *{animation-play-state:paused!important}',
    '@media (prefers-reduced-motion:reduce){.pk-sahne *{animation:none!important}.pk-sahne .pa-ciz{stroke-dashoffset:0}}',
    /* menü kilidi */
    '.sidebar-item.pk-kilit>a{opacity:.62}',
    '.sidebar-item.pk-kilit>a::after{content:"🔒";margin-left:auto;font-size:12px;padding-left:6px}',
    '[data-medlab-open].pk-kilit{position:relative}',
    '[data-medlab-open].pk-kilit::after{content:"🔒 paket";position:absolute;top:8px;right:8px;padding:2px 8px;border-radius:999px;background:#0D1838;color:#fff;font:600 11px/1.6 system-ui,sans-serif}',
    /* vitrin / paketlerim penceresi */
    '.pk-perde{position:fixed;inset:0;z-index:2147483600;background:rgba(13,24,56,.55);display:grid;place-items:center;padding:14px;opacity:0;transition:opacity .25s}',
    '.pk-perde.on{opacity:1}',
    '.pk-pen{position:relative;width:min(980px,100%);max-height:calc(100dvh - 28px);overflow:auto;border-radius:22px;background:#FFFDF8;border:2px solid #0D1838;box-shadow:8px 8px 0 #0D1838;color:#1F2533;transform:translateY(16px) scale(.98);transition:transform .35s cubic-bezier(.3,1.3,.5,1)}',
    '.pk-perde.on .pk-pen{transform:none}',
    '.pk-kapat{position:absolute;top:12px;right:12px;width:40px;height:40px;border-radius:50%;border:1.5px solid #0D1838;background:#fff;font-size:20px;cursor:pointer;z-index:2}',
    '.pk-vit{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:0}',
    '.pk-vit-sol{padding:18px;background:var(--pa);border-right:2px solid #0D1838;display:grid;place-items:center;border-radius:20px 0 0 20px}',
    '.pk-vit-sol .pk-illu{width:100%;max-width:none;border-radius:14px;border:2px solid #0D1838;background:#fff}',
    '.pk-vit-sag{padding:28px 28px 22px}',
    '.pk-et{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:#0D1838;color:#fff;font:700 12px system-ui,sans-serif;letter-spacing:.02em}',
    '.pk-vit h2{margin:10px 0 6px;font:800 clamp(26px,3vw,36px) "Bricolage Grotesque",system-ui,sans-serif;letter-spacing:-.02em}',
    '.pk-vit p.oz{margin:0 0 14px;font-size:16px;color:#3C4766}',
    '.pk-ul{list-style:none;margin:0 0 14px;padding:0;display:grid;gap:7px}',
    '.pk-ul li{display:flex;gap:8px;align-items:flex-start;font-size:14.5px;opacity:0;animation:pkGir .45s forwards;animation-delay:calc(var(--i)*.08s + .15s)}',
    '.pk-ul li::before{content:"✓";flex:none;width:20px;height:20px;border-radius:50%;background:var(--pr);color:#fff;font-size:12px;display:grid;place-items:center}',
    '@keyframes pkGir{from{opacity:0;transform:translateX(-8px)}to{opacity:1;transform:none}}',
    '.pk-aca{display:flex;gap:10px;align-items:flex-start;padding:12px;border-radius:14px;background:#F3F6FB;border:1.5px dashed #9FB0CC;margin:0 0 14px;font-size:14px}',
    '.pk-aca b{display:block}',
    '.pk-aca i{flex:none;font-style:normal;width:34px;height:34px;border-radius:50%;background:#0D1838;color:#E8B53A;display:grid;place-items:center;font-size:17px}',
    '.pk-fiy{display:flex;align-items:baseline;gap:8px;margin:0 0 12px}.pk-fiy b{font:800 30px "Bricolage Grotesque",system-ui,sans-serif}.pk-fiy span{color:#6A7593}',
    '.pk-dug{display:flex;flex-wrap:wrap;gap:8px}',
    '.pk-b{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 18px;border-radius:999px;border:2px solid #0D1838;background:#0D1838;color:#fff;font:700 15px system-ui,sans-serif;cursor:pointer;text-decoration:none}',
    '.pk-b.g{background:#fff;color:#0D1838}',
    '.pk-not{margin:10px 0 0;font-size:12.5px;color:#6A7593}',
    '.pk-lis{padding:26px}',
    '.pk-lis h2{margin:0 0 4px;font:800 30px "Bricolage Grotesque",system-ui,sans-serif}',
    '.pk-cek{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 18px}',
    '.pk-cek span{padding:6px 10px;border-radius:999px;background:#E9F0FB;font-size:13px;font-weight:600}',
    '.pk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}',
    '.pk-k{position:relative;display:flex;flex-direction:column;gap:8px;padding:12px;border:2px solid #0D1838;border-radius:16px;background:#fff;text-align:left;box-shadow:3px 3px 0 #0D1838;transition:transform .15s}',
    '.pk-k-ac{display:flex;flex-direction:column;gap:6px;padding:0;border:0;background:none;text-align:left;cursor:pointer;font:inherit;color:inherit}',
    '.pk-k.sec{background:#F2FAF5;border-color:#1E8A55;box-shadow:3px 3px 0 #1E8A55}',
    '.pk-yak{font-weight:700;color:#B9821F!important}',
    '.pk-b.kk{min-height:36px;padding:0 12px;font-size:13px;justify-content:center}',
    '.pk-mini{margin:16px 0 0;padding:14px;border-radius:16px;background:#fff;border:1.5px solid #DCE2EE}',
    '.pk-mini-bas{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px;margin:0 0 10px}.pk-mini-bas b{font:800 20px "Bricolage Grotesque",system-ui,sans-serif;color:#0D1838}.pk-mini-bas span{font-size:13px;color:#6A7593}',
    '.pk-mini-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}',
    '.pk-mini-k{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:3px;padding:8px;border:1.5px solid #0D1838;border-radius:12px;background:#fff;cursor:pointer;font:inherit;color:#1F2533;text-align:left;transition:transform .15s}',
    '.pk-mini-k:hover{transform:translateY(-2px);box-shadow:3px 3px 0 #0D1838}',
    '.pk-mini-k .pk-illu{background:var(--pa);border-radius:8px}',
    '.pk-mini-k b{font-size:13.5px}.pk-mini-k small{font-size:11.5px;color:#B9821F;font-weight:700}',
    '.pk-mini-k i{position:absolute;top:6px;right:6px;padding:1px 6px;border-radius:999px;background:#E8B53A;font:700 10px/1.6 system-ui,sans-serif;font-style:normal}',
    '.pk-mini-k.oneri{outline:3px solid #E8B53A;outline-offset:2px}',
    '.pk-k:hover{transform:translateY(-3px)}',
    '.pk-k .pk-illu{background:var(--pa);border-radius:10px}',
    '.pk-k b{font-size:16px}.pk-k small{color:#6A7593;font-size:12.5px;line-height:1.35}',
    '.pk-dr{position:absolute;top:10px;left:10px;padding:2px 9px;border-radius:999px;font:700 11px/1.7 system-ui,sans-serif;background:#fff;border:1.5px solid #0D1838}',
    '.pk-dr.acik{background:#1E8A55;color:#fff;border-color:#1E8A55}.pk-dr.deneme{background:#E8B53A;border-color:#E8B53A}.pk-dr.yakin{background:#0D1838;color:#fff}',
    '.pk-k.oneri{outline:3px solid #E8B53A;outline-offset:3px}',
    '.pk-onerib{margin:0 0 12px;padding:10px 12px;border-radius:12px;background:#FFF7DE;font-size:14px}',
    '@media(max-width:760px){.pk-vit{grid-template-columns:1fr}.pk-vit-sol{border-right:0;border-bottom:2px solid #0D1838;border-radius:20px 20px 0 0;padding:18px}.pk-vit-sol .pk-illu{max-width:none}}',
    /* Acadia paket şeridi */
    '#acadia-paket{padding:.45rem .85rem;border-bottom:1px solid rgba(22,50,92,.06);background:linear-gradient(90deg,var(--pa,#E9F0FB),#fff);font-size:.78rem}',
    '#acadia-paket .ap-ad{display:flex;align-items:center;gap:6px;font-weight:700;color:#0D1838}',
    '#acadia-paket .ap-ad i{font-style:normal}',
    '#acadia-paket .ap-s{display:flex;gap:5px;overflow-x:auto;margin-top:5px;padding-bottom:2px}',
    '#acadia-paket .ap-s button{flex:none;border:1px solid rgba(22,50,92,.2);background:#fff;border-radius:999px;padding:3px 9px;font:inherit;font-size:.74rem;cursor:pointer;color:#16325C}',
    '#acadia-paket .ap-s button:hover{border-color:#0D1838}',
    '#side-paketlerim .pk-yeni{margin-left:auto;padding:1px 7px;border-radius:999px;background:#E8B53A;color:#0D1838;font-size:10.5px;font-weight:800}'
  ].join('\n');
  var stil = function () { if (D.getElementById('pk-stil')) return; var s = D.createElement('style'); s.id = 'pk-stil'; s.textContent = CSS; (D.head || D.documentElement).appendChild(s); };

  /* ---------------- pencere ---------------- */
  var pencere = function (html, cls) {
    stil(); var p = D.createElement('div'); p.className = 'pk-perde'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true');
    p.innerHTML = '<div class="pk-pen ' + (cls || '') + '"><button type="button" class="pk-kapat" aria-label="Kapat">×</button>' + html + '</div>';
    D.body.appendChild(p); requestAnimationFrame(function () { p.classList.add('on'); });
    var kapa = function () { p.classList.remove('on'); setTimeout(function () { p.remove(); }, 260); D.removeEventListener('keydown', esc); };
    var esc = function (e) { if (e.key === 'Escape') kapa(); };
    D.addEventListener('keydown', esc);
    p.addEventListener('click', function (e) { if (e.target === p || e.target.closest('.pk-kapat')) kapa(); });
    lsafe(function () { p.querySelector('.pk-kapat').focus(); });
    return { el: p, kapa: kapa };
  };
  var durumEtiket = function (code) {
    var p = BY[code]; if (p.soon) return ['yakin', 'yakında'];
    if (!kilitli(durum)) return durum.kaynak === 'deneme' ? ['deneme', 'deneme'] : ['acik', 'açık'];
    if (durum.kaynak === 'yonetici' || durum.kaynak === 'eski') return ['acik', 'açık'];
    if (durum.kaynak === 'deneme') return ['deneme', 'deneme'];
    return sahipKume(durum)[code] ? ['acik', 'sende'] : ['', 'kilitli'];
  };
  var seciliMi = function (code) { var s = secimOku(); return !!(s && s.indexOf(code) >= 0); };
  var secDug = function (code, kucuk) {
    var p = BY[code], s = secimOku(), on = !!(s && s.indexOf(code) >= 0);
    if (p.soon) return '<button type="button" class="pk-b g' + (kucuk ? ' kk' : '') + '" disabled>Yakında</button>';
    if (!acikMi(durum, [code])) return '<button type="button" class="pk-b g' + (kucuk ? ' kk' : '') + '" disabled>Satın alma yakında</button>';
    return '<button type="button" class="pk-b' + (on ? ' g' : '') + (kucuk ? ' kk' : '') + '" data-pk-sec="' + code + '" aria-pressed="' + on + '">' + (on ? 'Panelimde ✓' : 'Panelime ekle') + '</button>';
  };
  var vitrin = function (code, sebep) {
    var p = BY[code]; if (!p) return;
    var ek = p.kind === 'eklenti' ? '<p class="pk-not">Eklenti: ' + p.requires.map(function (r) { return BY[r].ad; }).join(' ya da ') + ' paketine eklenir.</p>' : p.kind === 'set' ? '<p class="pk-not">İçerir: ' + p.includes.map(function (r) { return BY[r].ad; }).join(' + ') + '. Ayrı ayrı almaktan uygun olacak.</p>' : '';
    pencere('<div class="pk-vit" style="--pa:' + p.acik + ';--pr:' + p.renk + '"><div class="pk-vit-sol">' + illu(code) + '</div><div class="pk-vit-sag">' +
      '<span class="pk-et">' + p.ikon + ' ' + (p.kind === 'set' ? 'set paket' : p.kind === 'eklenti' ? 'eklenti' : 'alan paketi') + (sebep ? ' · bu modül bu pakette' : '') + '</span>' +
      '<h2>' + X(p.ad) + '</h2><p class="oz">' + X(p.oz) + '</p><ul class="pk-ul">' + p.icerik.map(function (x, i) { return '<li style="--i:' + i + '">' + X(x) + '</li>'; }).join('') + '</ul>' +
      '<div class="pk-aca"><i>✦</i><span><b>' + X(p.acadia.ad) + '</b>' + X(p.acadia.rol.charAt(0).toUpperCase() + p.acadia.rol.slice(1)) + '.</span></div>' +
      '<div class="pk-fiy"><b>Yakında</b><span>fiyat lansmanda açıklanacak</span></div>' +
      '<div class="pk-dug">' + secDug(code)  + '<button type="button" class="pk-b g" data-pk-hepsi>Bütün paketler</button></div>' + ek +
      (durum.kaynak === 'deneme' && durum.deneme_bitis ? '<p class="pk-not">Deneme süren: ' + new Date(durum.deneme_bitis).toLocaleDateString('tr-TR') + ' tarihine kadar her paket açık.</p>' : '') + '</div></div>', 'pk-vitrin');
  };
  var paketlerim = function () {
    var bolum = lsafe(function () { return W.__axDepartment || (W.currentUserProfile && W.currentUserProfile.department) || ''; }, '');
    var on = ONERI[bolum] || [];
    var kay = { yonetici: 'Yönetici hesabı: her paket açık.', eski: 'Erken üyelik: her paket hesabında kalıcı olarak açık.', deneme: 'Deneme haftası: her paket ' + (durum.deneme_bitis ? new Date(durum.deneme_bitis).toLocaleDateString('tr-TR') + ' tarihine kadar ' : '') + 'açık.', paket: 'Çekirdek her zaman açık; alan paketlerini dilediğin gibi ekle.', gecis: 'Paket sistemi hazırlanıyor: şimdilik her şey açık.', yok: '' }[durum.kaynak] || '';
    pencere('<div class="pk-lis"><span class="pk-et">✦ Acadex</span><h2>Paketlerim</h2><p class="oz" style="margin:0;color:#3C4766">' + X(kay) + '</p>' +
      '<p style="margin:16px 0 0;font-weight:700">Çekirdek · herkese açık</p><div class="pk-cek">' + CEKIRDEK.map(function (c) { return '<span>' + c[0] + ' ' + X(c[1]) + '</span>'; }).join('') + '</div>' +
      (on.length ? '<p class="pk-onerib">🎓 Bölümün için önerimiz: <b>' + on.map(function (c) { return BY[c].ad; }).join(' · ') + '</b></p>' : '') +
      '<div class="pk-grid">' + KATALOG.map(function (p) { var e = durumEtiket(p.code); return '<div class="pk-k' + (on.indexOf(p.code) === 0 ? ' oneri' : '') + (seciliMi(p.code) ? ' sec' : '') + '" style="--pa:' + p.acik + '"><span class="pk-dr ' + e[0] + '">' + e[1] + '</span><button type="button" class="pk-k-ac" data-pk-vitrin="' + p.code + '" aria-label="' + X(p.ad) + ' paketini incele">' + illu(p.code) + '<b>' + p.ikon + ' ' + X(p.ad) + '</b><small>' + X(p.oz) + '</small></button><small class="pk-yak">fiyat: yakında</small>' + secDug(p.code, true) + '</div>'; }).join('') + '</div>' +
      '<p class="pk-not">Paneline eklediğin paketlerin lab\'ları menüde ve MedLab\'de görünür; ötekiler gizlenir. Ücretsiz, Lite ve Premium planlar çekirdeğin kotasını belirler; alan paketleri bunların üstüne eklenir. Fiyatlar lansmanda açıklanacak.</p></div>', 'pk-paketlerim');
  };
  D.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-pk-vitrin],[data-pk-hepsi],[data-pk-iste],[data-pk-kapat],[data-pk-sec]'); if (!b) return;
    var perde = b.closest('.pk-perde');
    if (b.hasAttribute('data-pk-vitrin')) { if (perde) perde.remove(); vitrin(b.getAttribute('data-pk-vitrin')); return; }
    if (b.hasAttribute('data-pk-hepsi')) { if (perde) perde.remove(); paketlerim(); return; }
    if (b.hasAttribute('data-pk-kapat')) { if (perde) perde.click(); return; }
    if (b.hasAttribute('data-pk-sec')) {
      var c = b.getAttribute('data-pk-sec'), L = (secimOku() || []).slice(), i = L.indexOf(c);
      if (i >= 0) L.splice(i, 1); else L.push(c);
      secimYaz(L); var on = L.indexOf(c) >= 0; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('g', on); b.textContent = on ? 'Panelimde ✓' : 'Panelime ekle';
      var kk = b.closest('.pk-k'); if (kk) kk.classList.toggle('sec', on); return;
    }
    if (b.hasAttribute('data-pk-iste')) {
      b.disabled = true; b.textContent = 'Satın alma çok yakında';
      var n = D.createElement('p'); n.className = 'pk-not'; n.textContent = 'Ödeme adımı hazırlanıyor. Şimdilik paketi Acadex ekibine yazarak açtırabilirsin.'; b.parentNode.after(n);
    }
  });

  /* ---------------- seçim kaydı: profil (secili_paketler) + yerel yedek ---------------- */
  var secimYaz = function (L) {
    lsafe(function () { localStorage.setItem(SK, JSON.stringify(L)); });
    var p = lsafe(function () { return W.currentUserProfile; }, null); if (p) p.secili_paketler = L;
    var uid = lsafe(function () { return W.currentUser && W.currentUser.id; }, null);
    if (uid && W.supabaseClient && W.supabaseClient.from) lsafe(function () { W.supabaseClient.from('profiles').update({ secili_paketler: L }).eq('id', uid).then(function () { }, function () { }); });
    uygula(); serit();
  };
  /* ---------------- panel: görünürlük, menü girişi ---------------- */
  var uygula = function () {
    var sec = secimOku(), gor = function (k) { return gorunurSaf(durum, sec, k); };
    var gizle = function (el, h) { if (!el) return; if (h) { if (!el.hidden) { el.hidden = true; el.setAttribute('data-pk-gizli', '1'); } } else if (el.hasAttribute('data-pk-gizli')) { el.hidden = false; el.removeAttribute('data-pk-gizli'); } };
    D.querySelectorAll('.sidebar-item[id]').forEach(function (li) { var k = sidePaketleri(li.id); if (k.length) gizle(li, !gor(k)); });
    var labVar = false;
    D.querySelectorAll('[data-medlab-open]').forEach(function (b) { var g = gor(labPaketleri(b.getAttribute('data-medlab-open'))); if (g) labVar = true; gizle(b.closest('li') || b, !g); });
    if (D.querySelector('[data-medlab-open]')) gizle(D.getElementById('side-medlab'), !labVar);
    var yer = D.getElementById('side-settings');
    if (yer && !D.getElementById('side-paketlerim')) {
      var li = D.createElement('li'); li.className = 'sidebar-item'; li.id = 'side-paketlerim';
      li.innerHTML = '<a href="#paketlerim"><svg viewBox="0 0 24 24"><path d="M4 8 L12 4 L20 8 V16 L12 20 L4 16 Z"/><path d="M4 8 L12 12 L20 8 M12 12 V20"/></svg><span class="lbl">Paketlerim</span><span class="pk-yeni">yeni</span></a>';
      yer.parentNode.insertBefore(li, yer);
    }
  };
  /* kilitli menü/ızgara tıklaması: yakala, vitrini aç (ızgara kartları menü bağlantısını tıklar) */
  D.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.sidebar-item > a'); if (!a) return;
    var li = a.parentNode;
    if (li.id === 'side-paketlerim') { e.preventDefault(); paketlerim(); return; }
    if (!li.classList.contains('pk-kilit')) return;
    var k = sidePaketleri(li.id); if (!k.length) return;
    e.preventDefault(); e.stopImmediatePropagation(); vitrin(k[0], true);
  }, true);

  /* ---------------- Acadia: kimlik + başlangıç soruları + bağlam önü ---------------- */
  var bolumKodu = function () { var b = lsafe(function () { return W.__axDepartment || (W.currentUserProfile && W.currentUserProfile.department) || ''; }, ''); return (ONERI[b] || [])[0] || null; };
  var simdikiPaket = function () {
    var lab = lsafe(function () { return W.axMedLabAcadia && W.axMedLabAcadia.state().lab; }, null);
    if (lab) { var L = labPaketleri(lab); if (L.length) return L[0]; }
    var tab = lsafe(function () { return typeof currentActiveTab !== 'undefined' ? currentActiveTab : null; }, null); /* eslint-disable-line no-undef */
    if (tab && /^sandbox/.test(tab)) return 'muhendislik';
    if (tab === 'medlab') { var sl = (secimOku() || []).filter(function (c) { return c === 'tip' || c === 'saglik' || c === 'fullsaglik' || c === 'medica'; }); var b = sl[0] || bolumKodu(); return b && /^(tip|saglik|fullsaglik|medica)$/.test(b) ? b : 'saglik'; }
    return null;
  };
  var acadia = function () { var c = simdikiPaket(), p = c && BY[c]; return p ? { code: c, ikon: p.ikon, renk: p.acik, ad: p.acadia.ad, rol: p.acadia.rol, sorular: p.acadia.sorular } : { code: null, ikon: '✦', renk: '#E9F0FB', ad: CEKIRDEK_ACADIA.ad, rol: CEKIRDEK_ACADIA.rol, sorular: CEKIRDEK_ACADIA.sorular }; };
  var acadiaOn = function () {
    var a = acadia(), S = sahipKume(durum), sahip = kilitli(durum) && durum.kaynak === 'paket' ? Object.keys(S).map(function (c) { return BY[c] && BY[c].ad; }).filter(Boolean) : null;
    return '[Acadex paket bağlamı: rolün "' + a.ad + '" (' + a.rol + ').' + (sahip ? ' Öğrencinin paketleri: ' + (sahip.join(', ') || 'yalnız çekirdek') + '; sahip olmadığı modülü kullanıyormuş gibi yönlendirme.' : '') + ']\n';
  };
  var serit = function () {
    var pan = D.getElementById('acadia-panel'), bar = D.getElementById('acadia-context-bar'); if (!pan || !bar) return;
    var el = D.getElementById('acadia-paket'); if (!el) { el = D.createElement('div'); el.id = 'acadia-paket'; bar.parentNode.insertBefore(el, bar); }
    var a = acadia(); el.style.setProperty('--pa', a.renk);
    el.innerHTML = '<div class="ap-ad"><i>' + a.ikon + '</i>' + X(a.ad) + '</div><div class="ap-s">' + a.sorular.map(function (q) { return '<button type="button" data-ap-q="' + X(q) + '">' + X(q) + '</button>'; }).join('') + '</div>';
  };
  D.addEventListener('click', function (e) {
    var q = e.target.closest && e.target.closest('[data-ap-q]'); if (!q) return;
    var inp = D.getElementById('acadia-input'), f = D.getElementById('acadia-input-form'); if (!inp || !f) return;
    inp.value = q.getAttribute('data-ap-q'); if (f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit', { cancelable: true }));
  });
  var zincir = function () {
    if (W.axAcadiaPrefix && W.axAcadiaPrefix.__pk) return;
    var once = W.axAcadiaPrefix, f = function (t) { return acadiaOn() + (typeof once === 'function' ? lsafe(function () { return once(t); }, '') : ''); };
    f.__pk = true; W.axAcadiaPrefix = f;
  };

  /* ---------------- bölüm paketleri mini kartları (Paketim kitabı ve landing panosu) ---------------- */
  var bolumKartlari = function () {
    stil();
    var d = lsafe(function () { return W.currentUserProfile && W.currentUserProfile.department; }, null), on = ONERI[d] || [];
    return '<div class="pk-mini"><div class="pk-mini-bas"><b>Bölüm paketleri</b><span>çekirdeğin üstüne, yalnız işine yarayan · fiyatlar yakında</span></div><div class="pk-mini-l">' +
      KATALOG.map(function (p) { return '<button type="button" class="pk-mini-k' + (on.indexOf(p.code) === 0 ? ' oneri' : '') + '" data-pk-vitrin="' + p.code + '" style="--pa:' + p.acik + ';--pr:' + p.renk + '">' + illu(p.code) + '<b>' + p.ikon + ' ' + X(p.ad) + '</b><small>' + (p.soon ? 'yakında' : p.kind === 'eklenti' ? 'eklenti · yakında' : p.kind === 'set' ? 'set · yakında' : 'yakında') + '</small>' + (on.indexOf(p.code) === 0 ? '<i>bölümüne önerilen</i>' : '') + '</button>'; }).join('') + '</div></div>';
  };

  /* ---------------- dışa açılan ---------------- */
  W.acadexPaket = {
    KATALOG: KATALOG, CEKIRDEK: CEKIRDEK, ONERI: ONERI, illu: illu, fiyat: fiyat, stil: stil,
    durum: function () { return durum; }, hazir: function () { return hazir; },
    sahip: function (c) { return acikMi(durum, [c]); },
    labAcik: function (k) { var L = labPaketleri(k); if (gorunurSaf(durum, secimOku(), L)) return true; vitrin(L[0], true); return false; },
    sideAcik: function (id) { return acikMi(durum, sidePaketleri(id)); },
    vitrin: vitrin, paketlerim: paketlerim, acadia: acadia,
    _saf: { sahipKume: sahipKume, acikMi: acikMi, gorunurSaf: gorunurSaf, genislet: genislet, labPaketleri: labPaketleri, sidePaketleri: sidePaketleri },
    secim: function () { return secimOku(); }, secimYaz: function (L) { secimYaz(L); },
    bolumKartlari: function () { return bolumKartlari(); },
    yenile: function () { return yukle().then(function () { uygula(); serit(); }); },
    dinle: function (f) { dinle.push(f); }
  };

  /* panel sayfasında başlat (landing'de yalnız katalog + illüstrasyon kullanılır) */
  var panelde = function () { return !!D.getElementById('nav-menu'); };
  var basla = function () {
    if (!panelde()) return;
    stil(); uygula(); zincir();
    yukle().then(function () { uygula(); serit(); });
    var pan = D.getElementById('acadia-panel');
    if (pan && W.MutationObserver) new MutationObserver(function () { if (pan.style.display !== 'none') serit(); }).observe(pan, { attributes: true, attributeFilter: ['style'] });
    W.addEventListener('acadex:medlab-kapandi', serit);
    if (W.supabaseClient && W.supabaseClient.auth && W.supabaseClient.auth.onAuthStateChange) lsafe(function () { W.supabaseClient.auth.onAuthStateChange(function (ev) { if (ev === 'SIGNED_IN') W.acadexPaket.yenile(); }); });
    if (location.hash === '#paketlerim') setTimeout(paketlerim, 600);
  };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', basla); else basla();
  /* MedLab Acadia kendi önünü sonradan kurabilir: yükleme bitince zinciri tazele */
  W.addEventListener('load', function () { if (panelde()) { if (W.axAcadiaPrefix && !W.axAcadiaPrefix.__pk) zincir(); serit(); uygula(); } });
})();
