/* ===================== LexLab · BULUT KAYDI (22.12.2026) =====================
   Acadex oturumu yoksa (ya da misafirse) hiçbir şey değişmez: ilerleme bu tarayıcıda kalır.
   Oturum varsa acadex.lex.* kayıtları tek satırda tutulur: public.lexlab_ilerleme (RPC lexlab_ilerleme_yaz, iyimser kilit).
     · yalnız bulut değişmiş → buluttaki yüklenir; yalnız yerel değişmiş → gönderilir;
     · ikisi de değişmiş → birleştirilir (yüksek puan, birleşik kayıtlar; hiçbir ilerleme kaybolmaz).
   Buluttan gelen kayıt modüllerin belleğine sayfa yenilenerek girer: açılışta kendiliğinden, sonrasında "Yenile" düğmesiyle.
   Tablo henüz kurulmamışsa sessizce yerelde kalır. Künye: localStorage 'acadex.lexbulut' { uid, surum, ozet }.
   SQL: supabase/migrations/20261222_lexlab_bulut.sql. supabase-js yalnız oturum varken yüklenir. */
(function () {
'use strict';
var W = window, D = document, ON = 'acadex.lex.', KA = 'acadex.lexbulut', OTURUM = 'sb-yrcdvcsowblzmkpbmkut-auth-token';
var HARIC = { ses: 1, sira: 1, masa: 1, koltuk: 1 }, SINIR = 1500000;

/* ---------------- saf işlevler ---------------- */
var ozetle = function (o) { var t = JSON.stringify(Object.keys(o).sort().map(function (k) { return [k, o[k]]; })), h = 5381; for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36) + '.' + t.length; };
var nesne = function (x) { return x && typeof x === 'object' && !Array.isArray(x); };
/* a: bu cihaz, b: bulut */
var birlestir = function (a, b, ad) {
  if (a == null) return b; if (b == null) return a;
  if (typeof a === 'number' && typeof b === 'number') return Math.max(a, b);
  if (typeof a === 'boolean' && typeof b === 'boolean') return ad === 'tanitim' ? a || b : a;
  if (Array.isArray(a) && Array.isArray(b)) {
    var gor = {}, o = [];
    b.concat(a).forEach(function (x) { var k = JSON.stringify(x); if (!gor[k]) { gor[k] = 1; o.push(x); } });
    if (o.length && o.every(function (x) { return nesne(x) && typeof x.t === 'number'; })) o.sort(function (x, y) { return x.t - y.t; });
    return o;
  }
  if (nesne(a) && nesne(b)) {
    if (ad === 'ayar') return a;                                   /* ayarlar cihazındır */
    if (ad === 'son' && a.k !== b.k) return (b.t || 0) > (a.t || 0) ? b : a;
    /* aralıklı tekrar kutusu { k|n, t }: iki alan birlikte anlamlı, sonraki tarihli olan kalır */
    if (typeof a.t === 'number' && typeof b.t === 'number' && Object.keys(a).length <= 2) return b.t > a.t ? b : a;
    var s = {}; Object.keys(a).concat(Object.keys(b)).forEach(function (k) { if (!(k in s)) s[k] = birlestir(a[k], b[k], k); }); return s;
  }
  return a;
};
var hepsiniBirlestir = function (y, u) { var o = {}; Object.keys(y).concat(Object.keys(u)).forEach(function (k) { if (!(k in o)) o[k] = birlestir(y[k], u[k], k); }); return o; };
/* karar: ne yapılmalı */
var karar = function (yerel, uzak, kun, uid) {
  var bos = !Object.keys(yerel).length, ayni = !!kun && kun.uid === uid;
  if (kun && kun.uid && !ayni) return uzak ? 'al' : 'baskasi';     /* bu tarayıcıda başka hesabın kaydı var */
  if (!uzak) return bos ? 'yok' : 'gonder';
  if (bos && !ayni) return 'al';
  var kirli = !ayni || ozetle(yerel) !== kun.ozet, yeni = !ayni || uzak.surum !== kun.surum;
  return kirli && yeni ? 'birlestir' : kirli ? 'gonder' : yeni ? 'al' : 'yok';
};
W.LXBULUT = { ozetle: ozetle, birlestir: birlestir, hepsiniBirlestir: hepsiniBirlestir, karar: karar };
var G = W.LX; if (!G || !G.ls || !D.querySelector || typeof localStorage === 'undefined') return;

/* ---------------- yerel ---------------- */
var oku = function () { var o = {}; for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(ON) === 0 && !HARIC[k.slice(ON.length)]) { try { o[k.slice(ON.length)] = JSON.parse(localStorage.getItem(k)); } catch (e) { /* bozuk kayıt gönderilmez */ } } } return o; };
var yaz = function (v) { Object.keys(oku()).forEach(function (k) { if (!(k in v)) localStorage.removeItem(ON + k); }); Object.keys(v).forEach(function (k) { localStorage.setItem(ON + k, JSON.stringify(v[k])); }); };
var kunye = function () { try { return JSON.parse(localStorage.getItem(KA)); } catch (e) { return null; } };
var kunyeYaz = function (k) { try { localStorage.setItem(KA, JSON.stringify(k)); } catch (e) { /* dolu */ } };

/* ---------------- rozet ---------------- */
var BUL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 9.2 4.5 4.5 0 0 0 7 18z"/></svg>';
var ACIK = { yerel: 'İlerleme yalnız bu tarayıcıda. Giriş yaparsan başka cihazda da sürer.', ok: 'İlerleme Acadex hesabına kaydedildi.', gonder: 'İlerleme eşitleniyor.', hata: 'Buluta yazılamadı; ilerleme bu tarayıcıda güvende. Yeniden denemek için tıkla.', cevrimdisi: 'Bağlantı yok; bağlantı gelince eşitlenecek.', yenile: 'Başka cihazındaki ilerleme hazır. Yüklemek için tıkla.', kapali: 'İlerleme bu tarayıcıda saklanıyor.' };
var durum = 'yerel', sb = null, uid = null, zam = 0, calis = false, bekleyen = null;
var roz = D.createElement('button'); roz.type = 'button'; roz.className = 'lx-tb ek-ib bl-b'; roz.innerHTML = BUL;
var rozYaz = function (d) { durum = d; roz.setAttribute('data-d', d); roz.title = ACIK[d]; roz.setAttribute('aria-label', 'Bulut kaydı. ' + ACIK[d]); };
var yer = D.querySelector('#ek-ayar-b'); if (yer) yer.parentNode.insertBefore(roz, yer);
roz.onclick = function () { if (durum === 'yerel') { location.href = '../login.html?sonra=hukuk'; return; } if (durum === 'yenile') { yukle(bekleyen); return; } if (durum === 'hata' || durum === 'cevrimdisi') { esitle(false); return; } G.toast(ACIK[durum]); };
rozYaz('yerel');

/* ---------------- eşitleme ---------------- */
var yukle = function (u) {
  var yk = 'acadex.lexyedek.' + uid, bk = null, v = u.veri || {}; try { bk = JSON.parse(localStorage.getItem(yk)); } catch (e) { /* yok */ }
  if (bk) v = hepsiniBirlestir(bk, v);                              /* bu hesabın, hesap değişirken kenara alınmış kaydı */
  yaz(v); kunyeYaz({ uid: uid, surum: u.surum, ozet: bk ? 'yedek' : ozetle(oku()) }); if (bk) localStorage.removeItem(yk);
  kapandi = true; location.reload();
};
var kapandi = false;
var getir = function () { return sb.from('lexlab_ilerleme').select('veri, surum').maybeSingle().then(function (r) { if (r.error) throw r.error; return r.data; }); };
var gonder = function (v, beklenen) {
  if (JSON.stringify(v).length > SINIR) throw new Error('boyut');
  return sb.rpc('lexlab_ilerleme_yaz', { p_veri: v, p_beklenen: beklenen }).then(function (r) { if (r.error) throw r.error; return r.data; });
};
var esitle = function (acilis) {
  if (!uid || calis || kapandi) return Promise.resolve(); calis = true; rozYaz('gonder');
  return getir().then(function (u) {
    var y = oku(), k = kunye(), ne = karar(y, u, k, uid);
    if (ne === 'baskasi') { try { localStorage.setItem('acadex.lexyedek.' + k.uid, JSON.stringify(y)); } catch (e) { rozYaz('kapali'); return; } yukle({ veri: {}, surum: 0 }); return; }
    if (ne === 'al') {
      if (k && k.uid && k.uid !== uid) { try { localStorage.setItem('acadex.lexyedek.' + k.uid, JSON.stringify(y)); } catch (e) { rozYaz('kapali'); return; } }
      if (acilis && !D.body.classList.contains('lx-sim-acik') && !D.querySelector('.lx-modal:not([hidden])')) yukle(u); else { bekleyen = u; rozYaz('yenile'); }
      return;
    }
    if (ne === 'yok') { rozYaz('ok'); return; }
    var v = ne === 'birlestir' ? hepsiniBirlestir(y, u.veri || {}) : y, oz = ozetle(v);
    return gonder(v, u ? u.surum : 0).then(function (s) {
      if (s && s.cakisma) { calis = false; return esitle(acilis); }
      if (ne === 'birlestir' && oz !== ozetle(y)) {
        var ys = { veri: v, surum: s.surum };
        if (acilis && !D.body.classList.contains('lx-sim-acik')) yukle(ys); else { bekleyen = ys; rozYaz('yenile'); }
        return;
      }
      kunyeYaz({ uid: uid, surum: s.surum, ozet: oz }); rozYaz('ok');
    });
  }).catch(function (e) {
    var kod = e && e.code;
    if (kod === 'PGRST202' || kod === 'PGRST205' || kod === '42P01') { rozYaz('kapali'); uid = null; return; }   /* tablo henüz kurulmadı */
    rozYaz(navigator.onLine === false ? 'cevrimdisi' : 'hata'); if (W.console) console.warn('[lexlab-bulut]', e && (e.message || e));
  }).then(function () { calis = false; });
};
var planla = function () { if (!uid || durum === 'yenile') return; clearTimeout(zam); zam = setTimeout(function () { esitle(false); }, 6000); };
var asil = G.ls.set; G.ls.set = function (k) { var r = asil.apply(this, arguments); if (!HARIC[k]) planla(); return r; };
D.addEventListener('visibilitychange', function () { if (D.visibilityState === 'hidden' && zam && uid && durum !== 'yenile') { clearTimeout(zam); zam = 0; esitle(false); } });
W.addEventListener('online', function () { if (durum === 'cevrimdisi') esitle(false); });

/* ---------------- oturum ---------------- */
var betik = function (u) { return new Promise(function (ok, no) { var s = D.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; D.head.appendChild(s); }); };
var varmi = false; try { varmi = !!localStorage.getItem(OTURUM); } catch (e) { /* gizli pencere */ }
if (!varmi) return;
(W.supabase ? Promise.resolve() : betik('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js')).then(function () { return betik('../js/supabase-config.js'); }).then(function () {
  /* global supabaseClient */
  sb = typeof supabaseClient !== 'undefined' ? supabaseClient : null; if (!sb) return;
  return sb.auth.getSession().then(function (r) { var u = r.data && r.data.session && r.data.session.user; if (!u || u.is_anonymous) return; uid = u.id; return esitle(true); });
}).catch(function () { rozYaz('cevrimdisi'); });
})();
