/* ================= ACADEX FİNANS: finans, muhasebe ve uluslararası ticaret istasyonları ================= */
/* Görünüm dashboard.html → #finans-view; stiller css/acadex-finans.css.
   Sekiz istasyon tek sayfada: labs/finans/index.html (?hub=1&tab=<istasyon>); şirket katları labs/sirket/.
   İstatistik giriş dersi (haftalık ders yolu, 11.11.2026) labs/istat/. Karttan açılınca
   tam ekran katmandaki iframe'e yüklenir; iframe zaten yüklüyse sayfa yeniden yüklenmez,
   istasyon postMessage ile değişir. Sitenin Acadia'sı MedLab köprüsünü kullanır
   (js/acadex-medlab-acadia.js → axMedLabHook('finans')). */
(function () {
  'use strict';
  var sec = document.getElementById('finans-view'); if (!sec) return;
  var lsafe = function (fn, fb) { try { return fn(); } catch (e) { return fb; } };
  var SRC = 'labs/finans/index.html';
  var ST = { zaman: 'Paranın zaman değeri', muhasebe: 'Muhasebe', borsa: 'Borsa ve portföy', dis: 'Dış ticaret', analiz: 'Finansal tablo analizi', makro: 'Kur ve makro', turev: 'Türev ürünler', kisisel: 'Kişisel finans' };
  window.AX_FINANS = ST;
  /* genel müdürlük (29.10.2026): şirket yönetimi katları ayrı lab'da (labs/sirket/), aynı katmanda açılır; anahtar 'sirket-<kat>' */
  var SK = { terazi: 'Bilanço terazisi', tablolar: 'Üç tablo ve nakit', maliyet: 'Maliyet ve başabaş', yatirim: 'Yatırım kararı', strateji: 'Strateji masası', org: 'Organizasyon', sim: 'Şirketi yönet' };
  window.AX_SIRKET = SK;
  /* istatistik giriş dersi (11.11.2026): haftalık ders yolu ayrı lab'da (labs/istat/), aynı katmanda açılır; anahtar 'istat-<yol|gN>' */
  var IST = { yol: 'Ders yolu', g1: '1. hafta · Veri ve ölçekler', g2: '2. hafta · Anakütle ve örneklem', g3: '3. hafta · Veri ve frekans tabloları', g4: '4. hafta · Grafikler', g5: '5. hafta · Mod ve medyan', g6: '6. hafta · Ortalamalar', g7: '7. hafta · Olasılık', g9: '9. hafta · Değişkenlik', g10: '10. hafta · Kesikli dağılımlar', g11: '11. hafta · Binom ve Poisson', g12: '12. hafta · Hipergeometrik', g13: '13. hafta · Sürekli değişken', g14: '14. hafta · Düzgün ve üstel', g15: '15. hafta · Normal dağılım', b1: 'Bahar 1 · Örnekleme yöntemleri', b2: 'Bahar 2 · Nokta tahmini', b3: 'Bahar 3 · Güven aralıkları', b4: 'Bahar 4 · Hipotez testi', b5: 'Bahar 5 · z, t, oran ve varyans testleri', b6: 'Bahar 6 · İki örneklem testleri', b7: 'Bahar 7 · ANOVA', b9: 'Bahar 9 · Korelasyon', b10: 'Bahar 10 · Regresyon', b11: 'Bahar 11 · Binom, işaret, ki-kare', b12: 'Bahar 12 · Sıra testleri', b13: 'Bahar 13 · İndeks sayıları', b14: 'Bahar 14 · Karar teorisi' };
  window.AX_ISTAT = IST;
  /* kariyer kulesi (06.12.2026): banka → KOBİ → holding mesaileri ayrı lab'da (labs/kule/); anahtar 'kule' ya da 'kule-<kat>[.<mesai>]' */
  var KULE = { kule: 'Kariyer kulesi', banka: 'Banka şubesi', kobi: 'KOBİ ve mali müşavirlik', holding: 'Holding finans koordinatörlüğü' };
  window.AX_KULE = KULE;
  var labOf = function (k) { return /^kule(-|$)/.test(k) ? 'kule' : /^sirket-/.test(k) ? 'sirket' : /^istat-/.test(k) ? 'istat' : 'finans'; };
  var info = function (k) {
    if (labOf(k) === 'kule') { var h = k === 'kule' ? 'kule' : k.slice(5), kat = h.split('.')[0]; return KULE[kat] && /^[a-z]+(\.[a-z]+)?$/.test(h) ? { lab: 'kule', tab: h, src: 'labs/kule/index.html', name: 'Acadex Finans · ' + KULE[kat] } : null; }
    if (labOf(k) === 'sirket') { var t = k.slice(7); return SK[t] ? { lab: 'sirket', tab: t, src: 'labs/sirket/index.html', name: 'Acadex Şirket · ' + SK[t] } : null; }
    if (labOf(k) === 'istat') { var u = k.slice(6); return IST[u] ? { lab: 'istat', tab: u, src: 'labs/istat/index.html', name: 'Acadex İstatistik · ' + IST[u] } : null; }
    return ST[k] ? { lab: 'finans', tab: k, src: SRC, name: 'Acadex Finans · ' + ST[k] } : null;
  };
  var curLab = null;

  /* tam ekran katman: section'a geçiş animasyonunda transform verildiği için body'ye taşınır */
  var run = sec.querySelector('[data-finans-run]'), frame = run.querySelector('[data-finans-frame]');
  var titleEl = run.querySelector('[data-finans-title]'), newTab = run.querySelector('[data-finans-newtab]'), loadEl = run.querySelector('[data-finans-load]');
  document.body.appendChild(run);
  var cur = null, lastBtn = null, ready = false;
  var calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  var inset = function (b) {
    var r = lsafe(function () { return b && b.getBoundingClientRect(); }, null); if (!r || !r.width) return null;
    var W = window.innerWidth, H = window.innerHeight;
    return 'inset(' + Math.max(0, r.top) + 'px ' + Math.max(0, W - r.right) + 'px ' + Math.max(0, H - r.bottom) + 'px ' + Math.max(0, r.left) + 'px round 8px)';
  };
  var grow = function (b, back, done) {
    var from = calm ? null : inset(b);
    if (!from) { if (done) done(); return; }
    run.classList.remove('axm-grow'); run.style.clipPath = back ? 'inset(0 round 0)' : from; void run.offsetWidth;
    run.classList.add('axm-grow'); run.style.clipPath = back ? from : 'inset(0 round 0)';
    clearTimeout(grow.t); grow.t = setTimeout(function () { run.classList.remove('axm-grow'); run.style.clipPath = ''; if (done) done(); }, 560);
  };
  var hideLoad = function () { if (!loadEl || loadEl.hidden) return; loadEl.classList.add('out'); setTimeout(function () { loadEl.hidden = true; loadEl.classList.remove('out'); }, 360); };
  frame.addEventListener('load', function () { if (frame.getAttribute('src')) { ready = true; setTimeout(hideLoad, 200); } });

  var open = function (k) {
    var I = info(k); if (!I) return false;
    cur = k; titleEl.textContent = I.name; frame.title = I.name; newTab.href = I.src + '?tab=' + I.tab;
    if (!frame.getAttribute('src') || curLab !== I.lab) { ready = false; curLab = I.lab; if (loadEl) { loadEl.classList.remove('out'); loadEl.hidden = false; } frame.setAttribute('src', I.src + '?hub=1&tab=' + I.tab); }
    else if (ready) lsafe(function () { frame.contentWindow.postMessage({ src: 'axhost', type: 'tab', tab: I.tab }, location.origin); });
    else frame.setAttribute('src', I.src + '?hub=1&tab=' + I.tab);
    run.hidden = false; document.body.classList.add('axm-open');
    grow(lastBtn, false);
    if (typeof window.axMedLabHook === 'function') lsafe(function () { window.axMedLabHook(I.lab, frame); });
    setTimeout(function () { lsafe(function () { frame.focus(); }); }, 60);
    return true;
  };
  var close = function (now) {
    if (run.hidden) return;
    cur = null;
    if (typeof window.axMedLabHook === 'function') lsafe(function () { window.axMedLabHook(null, frame); });
    var b = lastBtn, fin = function () { run.hidden = true; document.body.classList.remove('axm-open'); if (istPaint) istPaint(); if (b && now !== true) lsafe(function () { b.focus(); }); };
    if (now !== true && sec.classList.contains('active')) grow(b, true, fin); else { clearTimeout(grow.t); run.classList.remove('axm-grow'); if (run.style) run.style.clipPath = ''; fin(); }
  };
  window.axFinansOpen = function (k) { if (typeof switchDashboardView === 'function') switchDashboardView('finans'); return open(k); };
  window.axFinansClose = close;

  sec.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-finans-open]'); if (!b) return;
    lastBtn = b; open(b.getAttribute('data-finans-open'));
  });
  run.querySelector('[data-finans-close]').addEventListener('click', close);
  /* Kenar cubugu ve misafir modu ders yolunu dogrudan acabilsin (11.11.2026). */
  window.axIstatAc = function () { open('istat-yol'); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !run.hidden && !document.querySelector('dialog[open]')) close(); });

  /* istatistik ders yolu: hafta düğmelerine ilerleme (localStorage 'acadex.istat.v1'; lab her değişimde 'progress' yollar) */
  var istPaint = function () {
    var box = sec.querySelector('[data-ist-yol]'); if (!box) return;
    var p = lsafe(function () { return JSON.parse(localStorage.getItem('acadex.istat.v1') || '{}') || {}; }, {}), done = 0, all = 0;
    Array.prototype.forEach.call(sec.querySelectorAll('[data-ist-yol] [data-finans-open^="istat-"]'), function (b) {
      var r = p[b.getAttribute('data-finans-open').slice(6)] || {}, n = (r.a ? 1 : 0) + (r.g ? 1 : 0) + (r.s != null && r.s >= 60 ? 1 : 0);
      all++; if (n === 3) done++;
      b.setAttribute('data-ist-n', String(n)); b.classList.toggle('is-last', p.last === b.getAttribute('data-finans-open').slice(6));
    });
    var t = sec.querySelector('[data-ist-n]'); if (t) t.textContent = done + ' / ' + all + ' hafta tamam';
  };
  istPaint();
  window.addEventListener('message', function (e) { var d = e.data; if (e.origin === location.origin && d && d.src === 'axlab' && d.lab === 'istat' && d.type === 'progress') { clearTimeout(istPaint.t); istPaint.t = setTimeout(istPaint, 200); } });
  window.addEventListener('storage', function (e) { if (e.key === 'acadex.istat.v1') istPaint(); });

  /* dashboard bağlantısı: kenar menü ve ilk açılış (MedLab'deki gibi) */
  if (typeof switchDashboardView === 'function') {
    var origSwitch = switchDashboardView;
    switchDashboardView = function (v) {
      var side = document.getElementById('side-finans'); if (side) side.classList.toggle('active', v === 'finans');
      if (v !== 'finans') close(true);
      if (v === 'finans' && !document.querySelector('.dashboard-view-section.active')) {
        sec.classList.add('active'); lsafe(function () { currentActiveTab = 'finans'; });
        Array.prototype.forEach.call(document.querySelectorAll('.sidebar-item.active'), function (x) { if (x !== side) x.classList.remove('active'); });
        return;
      }
      var r = origSwitch.apply(this, arguments);
      if (v === 'finans') Array.prototype.forEach.call(document.querySelectorAll('.sidebar-item.active'), function (x) { if (x !== side) x.classList.remove('active'); });
      return r;
    };
    window.switchDashboardView = switchDashboardView;
  }
})();
