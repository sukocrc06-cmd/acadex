/* ==========================================================================
   ACADINGO · paketler (assets/paket.js), 11.12.2026
   Hub'ın üstündeki paket şeridi: YDS, IELTS, TOEFL, Genel İngilizce.
   Paket e-postaya bağlı hesaba tanımlıdır: RPC acadex_paketlerim()
   (supabase/migrations/20261211_acadingo_paketleri.sql). Ödeme yok; yönetici verir.
   Kart tıklanınca: paket sende ise o paketin yerine gider (sınav → dosyada o sınav,
   seçim o sınava geçer; Genel → #genel). Sende değilse hangi hesaba bakıldığını söyler.
   Tek sınav paketin varsa sayfa o sınavla seçili açılır (assets/dosya.js → DOSYA.sec).
   Kilit YOK: Acadingo'ya giriş hâlâ kapalı beta kapısında (assets/kapi.js); bu şerit
   yalnız gösterir ve yönlendirir. Fiyat yok: "çok yakında".
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = W.document;
  /* SQL package_catalog'daki 'dil' satırlarıyla birebir (tests/ingilizce.js) */
  var PAKET = [
    { code: 'yds', ad: 'YDS', renk: '#E3A80F', yazi: 'var(--ink)', alt: 'ÖSYM · 80 soru', icerik: 'Optik form paneli: 10 soru tipi laboratuvarı, tam deneme, kelime ve dil bilgisi', sinav: 'yds', yol: 'yds.html' },
    { code: 'ielts', ad: 'IELTS', renk: '#C93B2B', yazi: '#fff', alt: 'Academic · band 0–9', icerik: '4 panel: Listening, Reading, Writing, Speaking', sinav: 'ielts', yol: 'ielts.html' },
    { code: 'toefl', ad: 'TOEFL', renk: '#2D5BD3', yazi: '#fff', alt: 'iBT 2026 · 1–6', icerik: '4 panel: Reading, Listening, Writing, Speaking', sinav: 'toefl' },
    { code: 'ingilizce', ad: 'Genel İngilizce', renk: '#2C7A4B', yazi: '#fff', alt: 'sınavdan bağımsız', icerik: '5 panel: Vocab, Listening, Reading, Speaking, Writing', sinav: null }
  ];
  /* RPC cevabından sahip olunan Acadingo paketleri; bilinmiyorsa null */
  function sahip(durum) {
    if (!durum || !Array.isArray(durum.paketler)) return null;
    var S = {}; durum.paketler.forEach(function (p) { if (p && p.code) S[p.code] = 1; });
    return PAKET.filter(function (p) { return S[p.code]; }).map(function (p) { return p.code; });
  }
  /* tek sınav paketi varsa o sınav; seçim zaten sahip olunan bir sınavdaysa dokunma */
  function acilisSinavi(kodlar, mevcut) {
    if (!kodlar) return null;
    var s = kodlar.filter(function (c) { return c !== 'ingilizce'; });
    if (mevcut && s.indexOf(mevcut) >= 0) return null;
    return s.length === 1 ? s[0] : null;
  }
  W.ACX_PAKET = { PAKET: PAKET, sahip: sahip, acilisSinavi: acilisSinavi };
  var bant = D && D.getElementById && D.getElementById('paketler'); if (!bant) return;

  /* ====================================================================== ekran */
  var esc = (W.ACX && W.ACX.esc) || function (t) { return String(t == null ? '' : t); };
  var liste = bant.querySelector('.pk-liste'), not = bant.querySelector('.pk-not'), kim = bant.querySelector('[data-pk-kim]');
  var durum = null, eposta = '', kodlar = null;
  function ciz() {
    var S = {}; (kodlar || []).forEach(function (c) { S[c] = 1; });
    liste.innerHTML = PAKET.map(function (p) {
      var var_ = !!S[p.code], dur = kodlar == null ? '<span class="pk-dur bekle">kontrol ediliyor…</span>' : var_ ? '<span class="pk-dur sende">senin paketin ✓</span>' : '<span class="pk-dur yakin">çok yakında</span>';
      return '<li><button type="button" class="pk-k' + (var_ ? ' sende' : '') + '" data-pk="' + p.code + '" style="--t:' + p.renk + ';--y:' + p.yazi + '">' +
        '<span class="pk-ust"><b>' + esc(p.ad) + '</b><small>' + esc(p.alt) + '</small></span><span class="pk-ic">' + esc(p.icerik) + '</span>' +
        '<span class="pk-alt">' + dur + '<em>' + (var_ ? 'Aç →' : 'paket fiyatı') + '</em></span></button></li>';
    }).join('');
    if (kim) kim.textContent = eposta ? eposta : 'bu hesap';
    /* panel bağlantıları (dosyadaki "IELTS paneli →"): paket yoksa kilitli görünür */
    D.querySelectorAll('[data-pk-gerek]').forEach(function (a) {
      var kilit = kodlar != null && kodlar.indexOf(a.dataset.pkGerek) < 0;
      a.classList.toggle('pk-kilitli', kilit);
      if (!a.dataset.metin) a.dataset.metin = a.textContent;
      a.textContent = kilit ? '🔒 ' + a.dataset.metin.replace(' →', '') : a.dataset.metin;
    });
  }
  function soyle(html) { if (!not) return; not.innerHTML = html; not.hidden = false; }
  function git(p) {
    if (p.yol) { location.href = p.yol; return; }   /* panel sayfası olan paket: doğrudan panele (sayfa kendi paket kapısıyla da denetler) */
    if (p.sinav) {
      if (W.DOSYA && W.DOSYA.sec) W.DOSYA.sec(p.sinav);
      if (W.DOSYA && W.DOSYA.git) W.DOSYA.git(p.sinav); else location.hash = 'dosya';
    } else { var g = D.getElementById('genel'); if (g) g.scrollIntoView({ behavior: W.ACX && W.ACX.sakin ? 'auto' : 'smooth' }); }
  }
  liste.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pk]'); if (!b) return;
    var p = PAKET.filter(function (x) { return x.code === b.dataset.pk; })[0]; if (!p) return;
    if (kodlar && kodlar.indexOf(p.code) >= 0) { if (not) not.hidden = true; git(p); return; }
    soyle('<b>' + esc(p.ad) + '</b> paketi <b>' + esc(eposta || 'bu hesap') + '</b> hesabında tanımlı değil. Ödeme çok yakında açılıyor; şimdilik paketleri Acadex ekibi tanımlıyor. ' +
      (p.sinav ? '<a href="#dosya" data-pk-goz="' + p.sinav + '">' + esc(p.ad) + ' sayfalarına yine de göz at →</a>' : '<a href="#genel" data-pk-goz="">Genel panellere göz at →</a>'));
  });
  D.addEventListener('click', function (e) {   /* kilitli panel bağlantısı: gitme, nedenini söyle */
    var a = e.target.closest('[data-pk-gerek].pk-kilitli'); if (!a) return; e.preventDefault();
    var p = PAKET.filter(function (x) { return x.code === a.dataset.pkGerek; })[0];
    soyle('<b>' + esc(p ? p.ad : '') + '</b> paneli yalnız bu paketi tanımlı hesaplara açık; <b>' + esc(eposta || 'bu hesap') + '</b> hesabında yok. Ödeme çok yakında açılıyor; şimdilik paketleri Acadex ekibi tanımlıyor.');
    if (not && not.scrollIntoView) not.scrollIntoView({ block: 'center', behavior: W.ACX && W.ACX.sakin ? 'auto' : 'smooth' });
  });
  if (not) not.addEventListener('click', function (e) {
    var a = e.target.closest('[data-pk-goz]'); if (!a) return; e.preventDefault();
    var p = PAKET.filter(function (x) { return (x.sinav || '') === a.dataset.pkGoz; })[0]; if (p) git(p);
  });
  ciz();

  function yukle() {
    var sb = W.supabaseClient;
    if (!sb || !sb.rpc) { kodlar = []; ciz(); return; }
    var oturum = sb.auth && sb.auth.getSession ? sb.auth.getSession().then(function (r) { var u = r && r.data && r.data.session && r.data.session.user; eposta = (u && u.email) || ''; }, function () {}) : Promise.resolve();
    oturum.then(function () { return sb.rpc('acadex_paketlerim'); }).then(function (r) {
      durum = r && !r.error ? r.data : null;
      kodlar = sahip(durum) || [];
      ciz();
      var mevcut = W.DOSYA && W.DOSYA.secili ? W.DOSYA.secili() : null, ilk = acilisSinavi(kodlar, mevcut);
      if (ilk && W.DOSYA && W.DOSYA.sec) W.DOSYA.sec(ilk);
    }, function () { kodlar = []; ciz(); });
  }
  /* kapı açılınca (oturum doğrulandı) sor */
  if (!D.documentElement.classList.contains('kapi')) yukle(); else D.addEventListener('acx:acik', yukle, { once: true });
})();
