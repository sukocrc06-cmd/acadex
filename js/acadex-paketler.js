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
    { code: 'hukuk', ad: 'Hukuk', kind: 'alan', ikon: '⚖️', renk: '#7A4B2A', acik: '#F6ECE3', ay: 8900, soon: true,
      oz: 'Vaka çöz, dilekçe yaz, duruşmaya hazırlan.',
      icerik: ['Vaka masası: olaydan hükme', 'Dilekçe ve sözleşme atölyesi', 'Duruşma simülasyonu', 'Kanun maddesi bilgi kartları'],
      moduller: { side: [], lab: [], url: [] },
      acadia: { ad: 'Acadia · Hukuk asistanı', rol: 'olayı hukuki niteleyen, ilgili kavramı ve gerekçeyi adım adım kuran hukuk mentoru (avukatlık hizmeti vermez)', sorular: ['Bu olayda hangi hukuki sorun var?', 'Dilekçemin gerekçe kısmını nasıl kurarım?', 'Bu kavramı örnek olayla anlat.'] } },
    { code: 'muhendislik', ad: 'Mühendislik', kind: 'alan', ikon: '⚙️', renk: '#0E7C86', acik: '#E1F4F5', ay: 8900,
      oz: 'Projeni kur, ekibinle çalış, formülü yaşa.',
      icerik: ['Sandbox: proje çalışma alanı', 'Ekip etkileşimi ve proje akışı', 'Formulo ileri: türetme ve uygulama', 'Proje sunumu şablonları'],
      moduller: { side: ['side-sandbox', 'side-sandbox-interaction'], lab: [], url: [] },
      acadia: { ad: 'Acadia · Proje mentoru', rol: 'mühendislik problemini adımlara bölen, formülü ve varsayımları denetleyen proje mentoru', sorular: ['Projemi hangi adımlara bölmeliyim?', 'Bu formülün varsayımları neler?', 'Hesabımda birim hatası var mı?'] } },
    { code: 'saglik', ad: 'Sağlık Bilimleri', kind: 'alan', ikon: '💊', renk: '#1E8A55', acik: '#E3F4EA', ay: 10900,
      oz: 'Hemşirelikten eczacılığa, bölümüne özel uygulama lab\'ları.',
      icerik: ['Hemşirelik Lab: vital, NEWS2, ilaç uygulama', 'Fizyo, Diyet, Odyoloji, DKT lab\'ları', 'Eczacılık Lab ve Farmakope', 'Dentis Lab: diş hekimliği kliniği', 'Cihaz Deposu'],
      moduller: { side: [], lab: ['hemsirelik', 'fizyo', 'diyet', 'odyoloji', 'dkt', 'eczacilik', 'farmakope', 'dentis', 'depo'], url: [] },
      acadia: { ad: 'Acadia · Klinik eğitmen', rol: 'uygulama adımlarını, doz hesabını ve hasta güvenliğini öğreten sağlık bilimleri eğitmeni (tanı ya da tedavi önerisi vermez)', sorular: ['Bu beceriyi adım adım anlat.', 'Doz hesabımı kontrol eder misin?', 'Bu vakada önceliğim ne olmalı?'] } },
    { code: 'tip', ad: 'Tıp', kind: 'alan', ikon: '🫀', renk: '#C8443D', acik: '#FBE6E4', ay: 12900,
      oz: '3B anatomiden ilaca, hekim gibi düşünmeyi öğren.',
      icerik: ['Anatomi Lab: 3B atlas ve kesitler', 'Farmakope: 365 çekirdek ilaç', 'Cihaz Deposu', 'Klinik akıl yürütme kartları'],
      moduller: { side: [], lab: ['anatomi', 'farmakope', 'depo'], url: [] },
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

  /* ---------------- illüstrasyonlar (240×160, hareket CSS ile; transform özniteliği taşıyan öğe CSS ile döndürülmez) ---------------- */
  var I = {
    mimarlik: '<rect x="20" y="118" width="200" height="6" rx="3" fill="#0D1838"/><path class="pk-ciz" pathLength="1" d="M50 118 V60 L120 26 L190 60 V118 M50 60 H190 M80 118 V80 H110 V118 M135 78 H170 V100 H135 Z" fill="none" stroke="#2F6BFF" stroke-width="3" stroke-linejoin="round"/><g class="pk-pergel"><path d="M120 18 L104 70 M120 18 L138 70" stroke="#0D1838" stroke-width="3" stroke-linecap="round"/><circle cx="120" cy="18" r="5" fill="#E8B53A" stroke="#0D1838" stroke-width="2"/></g>',
    hukuk: '<rect x="112" y="40" width="16" height="84" fill="#7A4B2A"/><rect x="80" y="122" width="80" height="10" rx="4" fill="#0D1838"/><g class="pk-terazi"><path d="M60 46 H180" stroke="#0D1838" stroke-width="4" stroke-linecap="round"/><path d="M68 46 L52 86 H84 Z M172 46 L156 86 H188 Z" fill="#F6ECE3" stroke="#0D1838" stroke-width="2.5" stroke-linejoin="round"/></g><circle cx="120" cy="40" r="8" fill="#E8B53A" stroke="#0D1838" stroke-width="2"/><g class="pk-tokmak"><rect x="168" y="100" width="40" height="14" rx="4" fill="#7A4B2A" stroke="#0D1838" stroke-width="2"/><path d="M188 114 V138" stroke="#0D1838" stroke-width="4" stroke-linecap="round"/></g>',
    muhendislik: '<g class="pk-cark1"><circle cx="90" cy="78" r="34" fill="#E1F4F5" stroke="#0E7C86" stroke-width="5" stroke-dasharray="10 7"/><circle cx="90" cy="78" r="12" fill="#0E7C86"/></g><g class="pk-cark2"><circle cx="152" cy="104" r="22" fill="#fff" stroke="#0D1838" stroke-width="5" stroke-dasharray="8 6"/><circle cx="152" cy="104" r="7" fill="#0D1838"/></g><path class="pk-ciz" pathLength="1" d="M20 140 H70 V126 H120 V140 H220" fill="none" stroke="#E8B53A" stroke-width="3"/>',
    saglik: '<path class="pk-ciz pk-tekrar" pathLength="1" d="M14 96 H70 L82 70 L96 122 L108 50 L122 110 L132 96 H226" fill="none" stroke="#1E8A55" stroke-width="4" stroke-linejoin="round"/><g class="pk-kapsul"><rect x="150" y="26" width="56" height="24" rx="12" fill="#fff" stroke="#0D1838" stroke-width="2.5"/><path d="M178 26 h16 a12 12 0 0 1 0 24 h-16 z" fill="#1E8A55" stroke="#0D1838" stroke-width="2.5"/></g><path d="M40 30 v26 a18 18 0 0 0 36 0 v-26" fill="none" stroke="#0D1838" stroke-width="3"/><circle cx="58" cy="78" r="6" fill="#E8B53A" stroke="#0D1838" stroke-width="2"/>',
    tip: '<g class="pk-kalp"><path d="M120 128 C70 96 48 70 62 46 C74 26 104 30 120 52 C136 30 166 26 178 46 C192 70 170 96 120 128 Z" fill="#C8443D" stroke="#0D1838" stroke-width="3"/><path d="M104 50 C106 66 114 74 120 80 M138 46 C134 60 128 70 120 80" stroke="#FBE6E4" stroke-width="3" fill="none"/></g><path class="pk-ciz pk-tekrar" pathLength="1" d="M10 140 H80 L88 128 L96 150 L104 120 L112 140 H230" fill="none" stroke="#0D1838" stroke-width="2.5"/>',
    medica: '<rect x="56" y="40" width="128" height="92" rx="4" fill="#fff" stroke="#0D1838" stroke-width="3"/><rect x="104" y="18" width="32" height="28" rx="3" fill="#6B4FB3" stroke="#0D1838" stroke-width="2.5"/><path d="M120 24 V40 M112 32 H128" stroke="#fff" stroke-width="4"/>' + [0, 1, 2].map(function (r) { return [0, 1, 2, 3].map(function (c) { return '<rect class="pk-pencere" style="animation-delay:' + ((r * 4 + c) * 0.35) + 's" x="' + (68 + c * 28) + '" y="' + (56 + r * 22) + '" width="16" height="12" rx="2" fill="#FBEBC9" stroke="#0D1838" stroke-width="1.5"/>'; }).join(''); }).join('') + '<g class="pk-ambulans"><rect x="0" y="122" width="44" height="22" rx="4" fill="#fff" stroke="#0D1838" stroke-width="2.5"/><path d="M14 128 v10 M9 133 h10" stroke="#C8443D" stroke-width="3"/><circle cx="10" cy="146" r="5" fill="#0D1838"/><circle cx="34" cy="146" r="5" fill="#0D1838"/></g>',
    fullsaglik: '<g class="pk-halka"><circle cx="120" cy="80" r="58" fill="none" stroke="#2F6BFF" stroke-width="3" stroke-dasharray="6 9"/></g><g class="pk-kalp"><path d="M120 110 C92 92 80 78 88 64 C95 52 112 54 120 66 C128 54 145 52 152 64 C160 78 148 92 120 110 Z" fill="#C8443D" stroke="#0D1838" stroke-width="2.5"/></g><circle cx="62" cy="40" r="16" fill="#1E8A55" stroke="#0D1838" stroke-width="2.5"/><path d="M62 32 v16 M54 40 h16" stroke="#fff" stroke-width="4"/><rect x="164" y="112" width="34" height="30" rx="3" fill="#6B4FB3" stroke="#0D1838" stroke-width="2.5"/><path d="M181 118 v18 M172 127 h18" stroke="#fff" stroke-width="3.5"/>',
    finans: '<path d="M30 134 H214" stroke="#0D1838" stroke-width="3"/>' + [[44, 40], [80, 62], [116, 50], [152, 86], [188, 104]].map(function (b, i) { return '<rect class="pk-bar" style="animation-delay:' + (i * 0.15) + 's" x="' + b[0] + '" y="' + (134 - b[1]) + '" width="24" height="' + b[1] + '" rx="3" fill="' + (i === 4 ? '#B9821F' : '#FBEBC9') + '" stroke="#0D1838" stroke-width="2"/>'; }).join('') + '<path class="pk-ciz" pathLength="1" d="M44 96 L92 76 L128 84 L164 48 L206 26" fill="none" stroke="#1E8A55" stroke-width="3.5" stroke-linecap="round"/><g class="pk-kapsul"><circle cx="206" cy="26" r="11" fill="#E8B53A" stroke="#0D1838" stroke-width="2"/></g>'
  };
  var illu = function (code, cls) { return '<svg class="pk-illu ' + (cls || '') + '" viewBox="0 0 240 160" role="img" aria-label="' + X((BY[code] || {}).ad || '') + ' paketi">' + (I[code] || '') + '</svg>'; };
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
    '.pk-vit{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:0}',
    '.pk-vit-sol{padding:28px;background:var(--pa);border-right:2px solid #0D1838;display:grid;place-items:center;border-radius:20px 0 0 20px}',
    '.pk-vit-sol .pk-illu{max-width:340px}',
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
    '@media(max-width:760px){.pk-vit{grid-template-columns:1fr}.pk-vit-sol{border-right:0;border-bottom:2px solid #0D1838;border-radius:20px 20px 0 0;padding:18px}.pk-vit-sol .pk-illu{max-width:240px}}',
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
