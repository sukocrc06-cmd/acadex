/* ===================== ACADEX CAD · BULUT KAYDI (Supabase, 02.12.2026) =====================
   Giriş yoksa (ya da misafir oturumu) her şey eskisi gibi yerelde kalır; üst çubukta "Yerel · Giriş yap".
   Giriş varsa:
     - açılışta buluttaki proje listesi okunur; yerelde olmayan ya da bulutta daha yeni olan (yerelde değişmemiş) projeler indirilir
     - yerelde hiç eşitlenmemiş projeler bu kullanıcının hesabına taşınır (giriş yapınca buluta taşınır)
     - her otomatik kayıttan 2,5 sn sonra değişen projeler gönderilir: public.cad_proje_yaz (iyimser kilit, surum)
     - çakışma: yerel hâl yazılır, buluttaki öteki hâl "(diğer cihaz)" adıyla ayrı proje olarak indirilir (hiçbir şey kaybolmaz)
     - 5,5 MB üstü çizim `cad` kovasına <uid>/<id>.json olarak gider, satırda depoda=true
     - silme: 30 sn geri alma süresi bitince satıra silindi=now() yazılır
   Eşitleme künyesi localStorage 'acadex.cad.bulut': { projeler: { id: { uid, surum, yerelT } } }.
   Tablo/kova: supabase/migrations/20261202_cad_bulut.sql. supabaseClient: ../js/supabase-config.js */
(function () {
'use strict';
var C = window.CAD, A = window.CAPP, K = window.CKOM, U = window.CUI, D = document, W = window;
if (!C || !A || !C.depo) return;
var sb = typeof supabaseClient !== 'undefined' ? supabaseClient : null;
var X = U && U.esc ? U.esc : function (t) { return String(t); };
var MAX_SATIR = 5500000, GECIKME = 2500;
var KUNYE_A = 'acadex.cad.bulut';
var kunye = (function () { try { return JSON.parse(localStorage.getItem(KUNYE_A)) || { projeler: {} }; } catch (e) { return { projeler: {} }; } })();
var kunyeYaz = function () { try { localStorage.setItem(KUNYE_A, JSON.stringify(kunye)); } catch (e) { } };
var uid = null, durum = 'yerel', sonT = 0, zam = 0, calisiyor = false, tekrar = false;

/* ---------------- durum rozeti (üst çubuk) ---------------- */
var css = D.createElement('style');
css.textContent = '.cd-bulut{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}.cd-bulut svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}' +
  '.cd-bulut[data-d="ok"] svg{color:#1F9D63}.cd-bulut[data-d="hata"] svg,.cd-bulut[data-d="cevrimdisi"] svg{color:#C98512}.cd-bulut[data-d="gonder"] svg{animation:cdBulutD 1.2s ease-in-out infinite}' +
  '@keyframes cdBulutD{50%{opacity:.35}}@media (max-width:1100px){.cd-bulut span{display:none}}.cd-logo{cursor:pointer}';
D.head.appendChild(css);
var ustR = D.querySelector('.cd-ust-r'), rozet = D.createElement('button');
rozet.type = 'button'; rozet.className = 'cd-tb cd-bulut';
var BULUT_IK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 9.2 4.5 4.5 0 0 0 7 18z"/></svg>';
if (ustR) ustR.insertBefore(rozet, ustR.firstChild);
var rozetYaz = function () {
  rozet.setAttribute('data-d', durum);
  var t = { yerel: 'Yerel · Giriş yap', ok: 'Bulutta' + (sonT ? ' · ' + new Date(sonT).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : ''), gonder: 'Eşitleniyor…', hata: 'Bulut hatası', cevrimdisi: 'Çevrimdışı' }[durum] || '';
  var uzun = { yerel: 'Projeler yalnız bu tarayıcıda. Giriş yaparsan buluta taşınır ve her cihazda açılır.', ok: 'Projeler Acadex hesabına kaydediliyor.', gonder: 'Değişiklikler buluta gönderiliyor.', hata: 'Buluta yazılamadı; yerelde güvende. Tıkla: yeniden dene.', cevrimdisi: 'Bağlantı yok; bağlantı gelince gönderilecek.' }[durum];
  rozet.innerHTML = BULUT_IK + '<span>' + X(t) + '</span>'; rozet.title = uzun; rozet.setAttribute('aria-label', t + '. ' + uzun);
};
rozet.onclick = function () {
  if (durum === 'yerel') { location.href = '../login.html?sonra=cad'; return; } /* js/auth.js SONRA_HEDEF izin listesi */
  if (durum === 'hata' || durum === 'cevrimdisi') { esitle(); return; }
  K.logCb('Bulut: ' + rozet.title, 'bilgi');
};
rozetYaz();
/* logo: Acadex paneline dön */
var logo = D.querySelector('.cd-logo');
if (logo) { logo.setAttribute('role', 'link'); logo.setAttribute('tabindex', '0'); logo.title = 'Acadex paneline dön'; var git = function () { location.href = '../dashboard.html'; }; logo.addEventListener('click', git); logo.addEventListener('keydown', function (e) { if (e.key === 'Enter') git(); }); }
if (!sb) return;

/* ---------------- yardımcılar ---------------- */
var projeler = function () { return C.depo.projeler; };
var kirli = function (id) { var p = projeler()[id], k = kunye.projeler[id]; if (!p || p._bekle) return false; if (!k || k.uid !== uid) return true; return (p.guncel || p.olustu || 0) > (k.yerelT || 0); };
var belgeAl = function (p) { return p && p.d; };
var hataYaz = function (e) { durum = navigator.onLine === false ? 'cevrimdisi' : 'hata'; rozetYaz(); if (W.console) console.warn('[cad-bulut]', e && (e.message || e)); };

/* ---------------- gönder ---------------- */
var gonder = function (id) {
  var p = projeler()[id], d = belgeAl(p); if (!d) return Promise.resolve();
  var k = kunye.projeler[id], yerelT = p.guncel || p.olustu || Date.now();
  var metin = JSON.stringify(d), buyuk = metin.length > MAX_SATIR;
  var yukle = buyuk ? sb.storage.from('cad').upload(uid + '/' + id + '.json', new Blob([metin], { type: 'application/json' }), { upsert: true, contentType: 'application/json' }).then(function (r) { if (r.error) throw r.error; }) : Promise.resolve();
  return yukle.then(function () {
    return sb.rpc('cad_proje_yaz', { p_id: id, p_ad: String(d.ad || 'Adsız çizim').slice(0, 120), p_profil: d.profil || 'temel', p_birim: d.birim || 'mm', p_nesne: (d.v || []).length,
      p_veri: buyuk ? null : d, p_depoda: buyuk, p_boyut: metin.length, p_surum: k && k.uid === uid ? k.surum : null });
  }).then(function (r) {
    if (r.error) throw r.error;
    var s = r.data || {};
    if (s.cakisma) return cakisma(id).then(function () { kunye.projeler[id] = { uid: uid, surum: s.surum, yerelT: 0 }; return gonder(id); });
    kunye.projeler[id] = { uid: uid, surum: s.surum, yerelT: yerelT }; kunyeYaz();
  });
};
/* buluttaki öteki hâli ayrı proje olarak indir */
var cakisma = function (id) {
  return indir(id).then(function (r) {
    if (!r || !r.d) return;
    var yeniId = 'p' + Date.now().toString(36) + 'b';
    r.d.ad = String(r.d.ad || 'Adsız çizim').replace(/ \(diğer cihaz\)$/, '') + ' (diğer cihaz)';
    projeler()[yeniId] = { id: yeniId, olustu: Date.now(), guncel: Date.now(), d: r.d, surumler: [], kaynak: null };
    C.depoYaz();
    K.logCb('Bulut: “' + r.d.ad.replace(' (diğer cihaz)', '') + '” başka bir cihazda da değişmiş. Senin hâlin kaydedildi; öteki hâl “' + r.d.ad + '” olarak Projeler\'e eklendi.', 'uyari');
  });
};
/* tek projenin belgesini indir */
var indir = function (id) {
  return sb.from('cad_projeler').select('id, veri, depoda, surum, updated_at').eq('id', id).maybeSingle().then(function (r) {
    if (r.error) throw r.error; var s = r.data; if (!s) return null;
    if (!s.depoda) return { d: s.veri, surum: s.surum, t: Date.parse(s.updated_at) };
    return sb.storage.from('cad').download(uid + '/' + id + '.json').then(function (f) { if (f.error) throw f.error; return f.data.text(); }).then(function (t) { return { d: JSON.parse(t), surum: s.surum, t: Date.parse(s.updated_at) }; });
  });
};

/* ---------------- tam eşitleme ---------------- */
var esitle = function () {
  if (!uid) return Promise.resolve();
  if (calisiyor) { tekrar = true; return Promise.resolve(); }
  calisiyor = true; durum = 'gonder'; rozetYaz();
  var aktifId = C.depo.aktif, aktifDegisti = false;
  return sb.from('cad_projeler').select('id, ad, surum, updated_at, silindi').then(function (r) {
    if (r.error) throw r.error;
    var uzak = {}; (r.data || []).forEach(function (s) { uzak[s.id] = s; });
    var is = Promise.resolve();
    /* 1) buluttan gelenler */
    Object.keys(uzak).forEach(function (id) {
      var s = uzak[id], p = projeler()[id], k = kunye.projeler[id];
      if (s.silindi) { if (p && !kirli(id) && k && k.uid === uid) { delete projeler()[id]; delete kunye.projeler[id]; if (C.depo.aktif === id) C.depo.aktif = null; C.idbSil && C.idbSil(id); aktifDegisti = aktifDegisti || id === aktifId; } return; }
      if (p && k && k.uid === uid && k.surum >= s.surum) return;      /* güncel */
      if (p && p._bekle) return;
      if (p && kirli(id) && k && k.uid === uid) return;               /* yerel değişmiş: gönderimde çakışma çözülür */
      if (p && (!k || k.uid !== uid) && kirli(id)) return;            /* aynı kimlik, eşitlenmemiş yerel: gönderimde çakışma */
      is = is.then(function () { return indir(id); }).then(function (g) {
        if (!g || !g.d) return;
        var q = projeler()[id];
        if (q) { q.d = g.d; q.guncel = g.t; q.idb = false; } else projeler()[id] = { id: id, olustu: g.t, guncel: g.t, d: g.d, surumler: [], kaynak: null };
        kunye.projeler[id] = { uid: uid, surum: g.surum, yerelT: g.t };
        if (id === aktifId) aktifDegisti = true;
      });
    });
    return is.then(function () {
      C.depoYaz(); kunyeYaz();
      /* 2) yerelden gidenler: değişmiş ya da hiç eşitlenmemiş (başka hesapla eşitlenmiş projeler taşınmaz) */
      var gid = Object.keys(projeler()).filter(function (id) { var k = kunye.projeler[id]; if (k && k.uid && k.uid !== uid) return false; return kirli(id); });
      return gid.reduce(function (pr, id) { return pr.then(function () { return gonder(id); }); }, Promise.resolve());
    });
  }).then(function () {
    calisiyor = false; sonT = Date.now(); durum = 'ok'; rozetYaz();
    if (aktifDegisti) { var p = C.projeAktif(); if (p && p.d) A.belgeAc(C.kopya(p.d), true); else if (A.projeler) A.projeler(); K.logCb('Bulut: açık proje başka bir cihazdaki son hâline güncellendi.', 'bilgi'); }
    if (tekrar) { tekrar = false; return esitle(); }
  }).catch(function (e) { calisiyor = false; hataYaz(e); });
};
var planla = function () { if (!uid) return; clearTimeout(zam); zam = setTimeout(esitle, GECIKME); };

/* yerel kayıtlar: depoYaz sonrası eşitlemeyi planla */
var dy0 = C.depoYaz;
C.depoYaz = function () { var r = dy0.apply(this, arguments); planla(); return r; };
/* silme: geri alma süresi (30 sn) bitince bulutta işaretle */
var ps0 = C.projeSil;
C.projeSil = function (id) {
  var r = ps0.apply(this, arguments);
  if (uid && kunye.projeler[id] && kunye.projeler[id].uid === uid) setTimeout(function () {
    if (projeler()[id]) return; /* geri alındı */
    sb.from('cad_projeler').update({ silindi: new Date().toISOString() }).eq('id', id).then(function (x) { if (!x.error) { delete kunye.projeler[id]; kunyeYaz(); } });
  }, 32000);
  return r;
};
W.addEventListener('online', function () { if (uid) esitle(); });
D.addEventListener('visibilitychange', function () { if (D.hidden && uid && Object.keys(projeler()).some(kirli)) { clearTimeout(zam); esitle(); } });

/* ---------------- oturum ---------------- */
var oturum = function (s) {
  var u = s && s.user, misafir = !!(u && (u.is_anonymous || (u.app_metadata && u.app_metadata.provider === 'anonymous')));
  var yeni = u && !misafir ? u.id : null;
  if (yeni === uid) return;
  uid = yeni;
  if (!uid) { durum = 'yerel'; rozetYaz(); return; }
  var bekle = function () { if (C.idbBekleyen && C.idbBekleyen()) { setTimeout(bekle, 300); return; } esitle(); };
  bekle();
};
sb.auth.getSession().then(function (r) { oturum(r.data && r.data.session); }).catch(function () { });
sb.auth.onAuthStateChange(function (_e, s) { oturum(s); });

W.CBULUT = { esitle: esitle, durum: function () { return { uid: uid, durum: durum, kunye: kunye }; } };
})();
