/* ===================== ACADEX CAD · ATÖLYE STÜDYOSUNDAN PROJE (cad/cad-studyo.js), 26.12.2026 =====================
   Adres: cad/?studyo=<proje kimliği>&kh=<kat yüksekliği>[&gez=1]. Atölyenin "Eskizden yapıya" projesini (localStorage acadex.atolye.studyo) CAD belgesine çevirir:
   kat planları yan yana durur, d.yapi her planı bir kata bağlar; gez=1 ise 3B gezinti doğrudan açılır.
   Geometri burada hesaplanmaz: atolye/studyo-geo.js ve studyo-plan.js yalnız bu adreste, istek üzerine iner.
   Aynı proje ikinci kez açılınca öğrencinin CAD'de değiştirdiği çizim açılır; stüdyoda proje değiştiyse yeni bir çizim kurulur, eskisi silinmez. */
(function (W) {
'use strict';
var C = W.CAD, A = W.CAPP, D = document; if (!C || !A) return;
var CS = C.studyo = {};
CS.imza = function (p) { var e = p.ev || {}, m = JSON.stringify([e.kutle && e.kutle.B, e.plan && e.plan.R, e.aks && [e.aks.nx, e.aks.ny, e.aks.sis], e.kesit && [e.kesit.kh, e.kesit.n, e.kesit.a], e.cephe && [e.cephe.m, e.cephe.cam, e.cephe.kir, e.cephe.pen, e.cephe.cati]]), h = 5381; for (var i = 0; i < m.length; i++) h = (h * 33 ^ m.charCodeAt(i)) >>> 0; return h.toString(36); };
var ZEMIN = { giris: 'Granit', ortak: 'Meşe parke', ozel: 'Laminat parke', servis: 'Seramik', dolasim: 'Terrazzo' };
/* STPLAN sonucu → CAD belgesi (birim cm; plan y ekseni güneye, CAD y ekseni kuzeye) */
CS.belge = function (p, P, kh) {
  var Y = P.kur(p, { kh: kh }); if (!Y) return null;
  var d = C.yeniBelge({ ad: p.ad, profil: 'mimari', ders: 'Atölye · proje stüdyosu', birim: 'cm' }), kat = function (a) { return C.mimariKatman ? C.mimariKatman(d, a) : a; }, B = p.ev.kutle.B, cp = P.cephe(p);
  var x0 = Math.min.apply(null, B.map(function (b) { return b.x; })), y0 = Math.min.apply(null, B.map(function (b) { return b.y; })), x1 = Math.max.apply(null, B.map(function (b) { return b.x + b.w; })), y1 = Math.max.apply(null, B.map(function (b) { return b.y + b.d; })), GEN = (x1 - x0) * 100, BOY = (y1 - y0) * 100, ARA = Math.ceil((GEN + 900) / 100) * 100, yv = function (v) { return Math.round(v * 10) / 10; }, BOL = [];
  Y.katlar.forEach(function (T, f) {
    var OX = ARA * f, q = function (x, y) { return [yv(OX + (x - x0) * 100), yv((y1 - y) * 100)]; }, DV = [];
    var duvar = function (Q, t, kap, malz) { var w = C.ekle(d, { tip: 'duvar', k: kat('DUVAR'), p: Q, t: t, hiza: 'o', kapali: !!kap, malz: malz }); DV.push(w); return w; };
    T.cevre.forEach(function (Z) { duvar(P.otele(Z, P.DIS / 2).map(function (c) { return q(c[0], c[1]); }), P.DIS * 100, true, 'tugla'); });
    T.ic.forEach(function (s) { duvar([q(s.a[0], s.a[1]), q(s.b[0], s.b[1])], P.IC * 100, false, 'gazbeton'); });
    /* en yakın duvar ve üzerindeki yer */
    var yer = function (n, dik) { var en = null; DV.forEach(function (w) { var s = 0, L = w.p.length; for (var i = 0; i < (w.kapali ? L : L - 1); i++) { var a = w.p[i], b = w.p[(i + 1) % L], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l > 1 && (Math.abs(dy) > Math.abs(dx)) === dik) { var t = ((n[0] - a[0]) * dx + (n[1] - a[1]) * dy) / l, u = Math.abs((n[0] - a[0]) * dy - (n[1] - a[1]) * dx) / l; if (t >= -1 && t <= l + 1 && (!en || u < en.u)) en = { u: u, s: s + t, w: w, d: [dx / l, dy / l] }; } s += l; } }); return en && en.u < 40 ? en : null; };
    T.dis.forEach(function (k) {
      var n = function (s) { var h = P.DIS / 2; return q(k.x0 + (k.x1 - k.x0) * s / k.L - k.nx * h, k.y0 + (k.y1 - k.y0) * s / k.L - k.ny * h); };
      k.pen.forEach(function (w) { var e = yer(n((w.a + w.b) / 2), !!k.nx), g = Math.round((w.b - w.a) * 100); if (e) C.ekle(d, { tip: 'pencere', k: kat('PENCERE'), duvar: e.w.id, s: yv(e.s), gen: g, tur: g > 90 ? 'cift' : 'tek', den: Math.round(w.y0 * 100), ust: Math.round(w.y1 * 100) }); });
      if (k.kapi != null) { var c = n(k.kapi), e = yer(c, !!k.nx); if (e) { var h = [-k.nx, k.ny], m = -e.d[1] * h[0] + e.d[0] * h[1]; C.ekle(d, { tip: 'kapi', k: kat('KAPI'), duvar: e.w.id, s: yv(e.s), gen: 180, yon: m >= 0 ? 1 : -1, mt: 'sol', tur: 'cift', cins: 'giris', yuk: Math.round(Math.min(Y.kh - .5, 2.4) * 100) }); } }
    });
    T.kapi.forEach(function (o) { var e = yer(q(o.x, o.y), o.dik); if (!e) return; var m = -e.d[1] * o.yon[0] + e.d[0] * -o.yon[1]; C.ekle(d, { tip: 'kapi', k: kat('KAPI'), duvar: e.w.id, s: yv(e.s), gen: Math.round(o.gen * 100), yon: m >= 0 ? 1 : -1, mt: 'sol', tur: o.cift ? 'cift' : 'tek' }); });
    T.kolon.forEach(function (c) { var n = q(c[0], c[1]); C.ekle(d, { tip: 'kolon', k: kat('KOLON'), x: n[0], y: n[1], b: 30, h2: 30, a: 0 }); });
    if (T.merdiven) { var M = T.merdiven, n = q(M.p[0], M.p[1]), u = [M.u[0], -M.u[1]], sol = [-u[1], u[0]], ters = sol[0] * M.e[0] + sol[1] * -M.e[1] < 0, o = { tip: 'merdiven', k: kat('MERDIVEN'), x: n[0], y: n[1], a: (Math.round(Math.atan2(u[1], u[0]) * 180 / Math.PI) + 360) % 360, gen: M.gen * 100, n: M.n, g: yv(M.a * 100), r: Math.round(M.kh / M.n * 1e4) / 100, tur: 'u', bos: M.bos * 100 }; if (ters) o.ters = true; C.ekle(d, o); }
    var no = 0; T.oda.forEach(function (o) { if (!o.p || o.m2 < 1.5) return; var c = q(o.c[0], o.c[1]); C.ekle(d, { tip: 'mahal', k: kat('MAHAL'), x: c[0], y: c[1], sinir: o.p.map(function (r) { return q(r[0], r[1]); }), no: (f ? f : 'Z') + String(++no).padStart(2, '0'), ad: o.ad, zemin: ZEMIN[o.z] || 'Seramik', h: 14 }); });
    if (p.ev.aks) { var S = p.ev.aks, i, v; for (i = 0; i <= S.nx; i++) { v = OX + GEN * i / S.nx; C.ekle(d, { tip: 'line', k: kat('AKS'), x1: yv(v), y1: -120, x2: yv(v), y2: yv(BOY + 160) }); C.ekle(d, { tip: 'circle', k: 'AKS', cx: yv(v), cy: yv(BOY + 190), r: 30 }); C.ekle(d, { tip: 'text', k: 'AKS', x: yv(v), y: yv(BOY + 176), h: 28, m: String(i + 1), a: 0, hz: 'o' }); } for (i = 0; i <= S.ny; i++) { v = BOY - BOY * i / S.ny; C.ekle(d, { tip: 'line', k: 'AKS', x1: OX - 160, y1: yv(v), x2: yv(OX + GEN + 120), y2: yv(v) }); C.ekle(d, { tip: 'circle', k: 'AKS', cx: OX - 190, cy: yv(v), r: 30 }); C.ekle(d, { tip: 'text', k: 'AKS', x: OX - 190, y: yv(v - 14), h: 28, m: 'ABCDEFGHIJKLM'[i], a: 0, hz: 'o' }); } }
    C.ekle(d, { tip: 'text', k: kat('YAZI'), x: yv(OX + GEN / 2), y: -230, h: 45, m: T.ad.toLocaleUpperCase('tr-TR') + ' PLANI  1/100', a: 0, hz: 'o' });
    BOL.push({ ad: T.ad, bolge: [OX - 260, -280, OX + GEN + 260, BOY + 260], taban: [yv(OX + GEN / 2), yv(BOY / 2)], H: Y.kh, tekrar: 1 });
  });
  d.yapi = { katlar: BOL, cati: cp.cati === 'besik' || cp.cati === 'kirma' ? { tip: cp.cati, sacak: .5, yon: GEN >= BOY ? 0 : 1 } : 'duz', malz: { dis: cp.m, disZ: cp.m, parapet: cp.m }, sinif: {} };
  d.studyo = { id: p.id, imza: CS.imza(p) }; d.aktif = 'DUVAR'; return d;
};
CS.proje = function (id) { try { return (JSON.parse(localStorage.getItem('acadex.atolye.studyo') || '[]') || []).filter(function (p) { return p && p.id === id; })[0] || null; } catch (e) { return null; } };
var log = function (t, s) { if (W.CKOM && W.CKOM.logCb) W.CKOM.logCb(t, s || 'bilgi'); };
var yukle = function (u) { return new Promise(function (ok, no) { var s = D.createElement('script'); s.src = u; s.onload = ok; s.onerror = function () { no(new Error(u)); }; D.head.appendChild(s); }); };
/* üst çubuktaki Atölye bağlantısı bu projeye döner */
var donus = function (id) { var a = D.querySelector('.cd-atolye'); if (!a) return; a.href = 'atolye/index.html?proje=' + encodeURIComponent(id) + '#kampanya'; a.textContent = '← Stüdyoya dön'; a.title = 'Atölyedeki projene dön'; };
/* gezinti hazır olunca girişten içeri yürüyerek başla (yalnız maket kuran sade görüntüleyicide olduğu gibi kalır) */
var gezin = function (d) { C.uc3b.gez(d); var a = C.yapi && C.yapi.acik && C.yapi.acik(); if (a && a.hazir) a.hazir.then(function () { setTimeout(function () { if (C.yapi.acik() === a && a.V) a.mod('yuru'); }, 500); }); };
CS.ac = function (id, gez, kh) {
  var p = CS.proje(id); if (!p || !p.ev || !p.ev.kutle || !p.ev.plan) { log('Stüdyo projesi bu cihazda bulunamadı ya da plan şeması yapılmamış. Atölyede projeyi açıp yeniden dene.', 'hata'); return Promise.resolve(null); }
  var im = CS.imza(p), PR = C.depo.projeler, es = Object.keys(PR).filter(function (k) { var d = PR[k].d; return d && d.studyo && d.studyo.id === id; }), ayni = es.filter(function (k) { return PR[k].d.studyo.imza === im; })[0], bit = function (d) { donus(id); if (gez && C.uc3b) setTimeout(function () { gezin(d); }, 150); return d; };
  if (ayni) { C.depo.aktif = ayni; C.depoYaz(); var e = C.kopya(PR[ayni].d); A.belgeAc(e, true); log('“' + p.ad + '” CAD’de kaldığın yerden açıldı.'); return Promise.resolve(bit(e)); }
  return yukle('atolye/studyo-geo.js?v=3').then(function () { return yukle('atolye/studyo-plan.js?v=1'); }).then(function () {
    var d = CS.belge(p, W.STPLAN, (p.ev.kesit && p.ev.kesit.kh) || kh || null); if (es.length) d.ad += ' (' + (es.length + 1) + ')'; C.projeYeni(d); A.belgeAc(d); log('Stüdyodaki “' + p.ad + '” projesi ' + d.yapi.katlar.length + ' kat planı olarak açıldı.' + (es.length ? ' Önceki çizimin Projeler’de duruyor.' : '')); return bit(d);
  }).catch(function (x) { log('Stüdyo projesi çizime çevrilemedi: ' + (x && x.message || x), 'hata'); return null; });
};
try { var q = new URLSearchParams(location.search), id = q.get('studyo'); if (id) setTimeout(function () { try { history.replaceState(null, '', location.pathname); } catch (e) { /* yok */ } if (C.idbBekleyen && C.idbBekleyen()) C.idbHazirla(function () { CS.ac(id, q.get('gez'), +q.get('kh') || null); }); else CS.ac(id, q.get('gez'), +q.get('kh') || null); }, 450); } catch (e) { /* yok */ }
})(window);
