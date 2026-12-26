/* ===================== ACADEX ATÖLYE · BULUT İLERLEMESİ (Supabase, 02.12.2026) =====================
   Giriş yoksa (ya da misafir) her şey yerelde kalır. Giriş varsa localStorage 'acadex.atolye.*' anahtarları tek bir
   public.atolye_ilerleme satırında (veri jsonb) tutulur.
   Açılışta: bulut ile yerel BİRLEŞTİRİLİR (hiçbir ilerleme kaybolmaz): okunan/izlenen konu birleşimi, puanlarda en iyisi,
   seri en uzunu, stüdyo projeleri kimliğe göre (son güncellenen), notlar/kartlar/günlük XP kayıt kayıt en yenisi.
   Birleşim yereli değiştirdiyse sayfa bir kez yenilenir (bütün modüller yeni veriyle başlasın diye).
   Sonra: yerel değişiklikler 4 sn gecikmeyle buluta yazılır (her 5 sn'de bir özet karşılaştırılır; sekme gizlenince hemen).
   Tablo: supabase/migrations/20261202_cad_bulut.sql. supabaseClient: ../../js/supabase-config.js */
(function () {
'use strict';
var D = document, W = window, A = W.ATL;
var sb = typeof supabaseClient !== 'undefined' ? supabaseClient : null;
if (!sb || !A) return;
var ON = 'acadex.atolye.';
var HARIC = { 'acadex.atolye.ek.bulutT': 1 };
var oku = function () { var o = {}; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(ON) === 0 && !HARIC[k]) { try { o[k.slice(ON.length)] = JSON.parse(localStorage.getItem(k)); } catch (e) { o[k.slice(ON.length)] = localStorage.getItem(k); } } } return o; };
var yaz = function (o) { Object.keys(o).forEach(function (k) { try { localStorage.setItem(ON + k, JSON.stringify(o[k])); } catch (e) { } }); };
var ozet = function (o) { var s = JSON.stringify(o, Object.keys(o).sort()), h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h + ':' + s.length; };
var nesne = function (x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; };
var maksAnah = function (a, b) { var o = Object.assign({}, nesne(a)); Object.keys(nesne(b)).forEach(function (k) { var v = b[k]; if (typeof v === 'number') o[k] = Math.max(typeof o[k] === 'number' ? o[k] : -Infinity, v); else if (!(k in o)) o[k] = v; }); return o; };
var zamanla = function (a, b, alan) { var o = Object.assign({}, nesne(a)); Object.keys(nesne(b)).forEach(function (k) { var x = o[k], y = b[k]; if (!x || ((y && y[alan]) || 0) > ((x && x[alan]) || 0)) o[k] = y; }); return o; };
/* anahtar anahtar birleştirme kuralları */
var KURAL = {
  ders: function (a, b) { a = nesne(a); b = nesne(b); return { ok: maksAnah(a.ok, b.ok), izl: maksAnah(a.izl, b.izl), test: maksAnah(a.test, b.test) }; },
  alis: maksAnah, juri: maksAnah, juriSert: maksAnah, cadak: maksAnah, arac: maksAnah,
  pratik: function (a, b) { var o = Object.assign({}, nesne(a)); Object.keys(nesne(b)).forEach(function (k) { var x = nesne(o[k]), y = nesne(b[k]); o[k] = { c: (y.c || '').length > (x.c || '').length ? y.c : x.c, p: Math.max(x.p || 0, y.p || 0) }; if (o[k].c == null) delete o[k].c; }); return o; },
  kamp: function (a, b) { return Math.max(+a || 0, +b || 0); },
  sira: function (a, b) { return Math.max(+a || 0, +b || 0); },
  gun: function (a, b) { a = nesne(a); b = nesne(b); return (b.seri || 0) > (a.seri || 0) || ((b.seri || 0) === (a.seri || 0) && String(b.son || '') > String(a.son || '')) ? b : a; },
  studyo: function (a, b) { var m = {}; (Array.isArray(a) ? a : []).concat(Array.isArray(b) ? b : []).forEach(function (p) { if (!p || !p.id) return; var x = m[p.id]; if (!x || (p.son || p.t || p.guncel || 0) > (x.son || x.t || x.guncel || 0)) m[p.id] = p; });   /* 26.12.2026: projenin zaman alanı `son` (studyo.js); eskiden olmayan alanlara bakılıyor, öteki cihazdaki yeni hâl siliniyordu */ return Object.keys(m).map(function (k) { return m[k]; }); },
  'ek.not': function (a, b) { return zamanla(a, b, 't'); },
  'ek.srs': function (a, b) { return { k: zamanla(nesne(a).k, nesne(b).k, 'son') }; },
  'ek.gunluk': function (a, b) { a = nesne(a); b = nesne(b); var g = maksAnah(a.gun, b.gun); return { gun: g, sonXp: null, hedef: a.hedef || b.hedef || 30, rekor: Math.max(a.rekor || 0, b.rekor || 0) }; },
  'ek.son': function (a, b) { return ((b && b.t) || 0) > ((a && a.t) || 0) ? b : a; }
};
var birlestir = function (yerel, uzak) {
  var o = Object.assign({}, uzak, yerel);
  Object.keys(uzak).forEach(function (k) { if (k in yerel && KURAL[k]) { try { o[k] = KURAL[k](yerel[k], uzak[k]); } catch (e) { o[k] = yerel[k]; } } });
  return o;
};

var uid = null, sonOzet = null, zam = 0, yaziyor = false;
var gonder = function () {
  if (!uid || yaziyor) return;
  var v = oku(), oz = ozet(v); if (oz === sonOzet) return;
  yaziyor = true;
  sb.from('atolye_ilerleme').upsert({ user_id: uid, veri: v }, { onConflict: 'user_id' }).then(function (r) {
    yaziyor = false; if (r.error) { if (W.console) console.warn('[atolye-bulut]', r.error.message); return; } sonOzet = oz;
  }, function () { yaziyor = false; });
};
var izle = function () { var oz = ozet(oku()); if (oz !== sonOzet) { clearTimeout(zam); zam = setTimeout(gonder, 4000); } };
var basla = function () {
  sb.from('atolye_ilerleme').select('veri').maybeSingle().then(function (r) {
    if (r.error) { if (W.console) console.warn('[atolye-bulut]', r.error.message); return; }
    var yerel = oku(), uzak = nesne(r.data && r.data.veri);
    if (Object.keys(uzak).length) {
      var b = birlestir(yerel, uzak);
      if (ozet(b) !== ozet(yerel)) {
        yaz(b);
        var bayrak = 'acadex.atolye.bulut.yenilendi';
        /* bellekteki modüller eski veriyle kalmasın: birleşim her değiştiğinde yenile; aynı birleşim için tekrar yenileme (döngü yok) */
        var oz = ozet(b); if (sessionStorage.getItem(bayrak) !== oz) { sessionStorage.setItem(bayrak, oz); location.reload(); return; }
      }
    }
    sonOzet = ozet(uzak); gonder();
    setInterval(izle, 5000);
  });
};
D.addEventListener('visibilitychange', function () { if (D.hidden && uid) { clearTimeout(zam); gonder(); } });
var oturum = function (s) {
  var u = s && s.user, misafir = !!(u && (u.is_anonymous || (u.app_metadata && u.app_metadata.provider === 'anonymous')));
  var yeni = u && !misafir ? u.id : null; if (yeni === uid) return; uid = yeni; if (uid) basla();
};
sb.auth.getSession().then(function (r) { oturum(r.data && r.data.session); }).catch(function () { });
sb.auth.onAuthStateChange(function (_e, s) { oturum(s); });
W.ABULUT = { birlestir: birlestir, gonder: gonder, durum: function () { return { uid: uid }; } };
})();
