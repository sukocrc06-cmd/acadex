/* ===================== ACADEX CAD · EK ÖZELLİKLER (02.12.2026) =====================
   1) Görünür "Projeyi sil" (üst çubuk ve Projeler listesi): onay penceresi + 30 saniye geri alma.
   2) Hazır şablonlar: 2+1 daire, ofis katı, derslik (mimari profil, DUVAR/KAPI/PENCERE/YAZI katmanları).
   3) Öğren sekmesine Atölye Akademi köprüsü. */
(function () {
'use strict';
var C = window.CAD, U = window.CUI, K = window.CKOM, A = window.CAPP, D = document;
if (!C || !A) return;
var X = U.esc, q = function (s, k) { return (k || D).querySelector(s); };

/* ---------------- proje silme ---------------- */
var geriBar = null, geriZ = 0;
var geriGoster = function (ad) {
  if (geriBar) geriBar.remove(); clearInterval(geriZ);
  geriBar = D.createElement('div'); geriBar.setAttribute('role', 'status');
  geriBar.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:300;display:flex;gap:12px;align-items:center;padding:10px 14px;border-radius:12px;background:#1E2230;color:#fff;box-shadow:0 10px 30px rgba(0,0,0,.35);font:600 14px Instrument Sans,system-ui,sans-serif';
  var n = 30; geriBar.innerHTML = '<span>“' + X(ad) + '” silindi</span><button type="button" style="border:0;border-radius:8px;padding:6px 12px;background:#41D98C;color:#0F1724;font:700 13px inherit;cursor:pointer">Geri al (<b>30</b>)</button>';
  D.body.appendChild(geriBar);
  q('button', geriBar).onclick = function () { if (C.projeGeri()) { K.logCb('Proje geri alındı.', 'ok'); geriBar.remove(); clearInterval(geriZ); var p = C.projeAktif(); if (p) A.belgeAc(C.kopya(p.d)); } else { K.logCb('Geri alma süresi doldu.', 'hata'); geriBar.remove(); } };
  geriZ = setInterval(function () { n--; var b = q('b', geriBar); if (b) b.textContent = n; if (n <= 0) { clearInterval(geriZ); if (geriBar) geriBar.remove(); } }, 1000);
};
A.projeSilSor = function (id, listeden) {
  var p = C.depo.projeler[id]; if (!p) { K.logCb('Silinecek açık proje yok.', 'hata'); return; }
  var k = A.modal('<span class="k">proje silinecek</span><h2>“' + X(p.d.ad) + '” silinsin mi?</h2><p>' + p.d.v.length + ' nesne ve ' + p.surumler.length + ' sürüm bu tarayıcıdan silinir. Sildikten sonra <b>30 saniye</b> içinde geri alabilirsin. Önce yedek istersen Dışa aktar → Proje dosyası (.acadex).</p><div class="cd-row"><button type="button" class="cd-btn" data-vz>Vazgeç</button><button type="button" class="cd-btn pri" style="background:#D9443B;border-color:#D9443B" data-evet>Evet, sil</button></div>');
  q('[data-vz]', k).onclick = function () { listeden ? A.projeler() : A.kapat(); };
  q('[data-evet]', k).onclick = function () {
    var ad = p.d.ad; C.projeSil(id); A.kapat();
    var ids = Object.keys(C.depo.projeler).sort(function (a, b) { var P = C.depo.projeler; return (P[b].guncel || P[b].olustu) - (P[a].guncel || P[a].olustu); });
    if (ids.length) { C.depo.aktif = ids[0]; C.depoYaz(); A.belgeAc(C.kopya(C.depo.projeler[ids[0]].d), true); }
    else { var d = C.yeniBelge({ ad: 'Yeni çizim', profil: 'temel' }); C.projeYeni(d); A.belgeAc(d, true); }
    geriGoster(ad); if (listeden) A.projeler();
  };
};

/* ---------------- şablonlar ---------------- */
var duvar = function (d, x0, y0, x1, y1, t) { var h = t / 2; [[x0 - h, y0 - h, x1 + h, y0 - h], [x1 + h, y0 - h, x1 + h, y1 + h], [x1 + h, y1 + h, x0 - h, y1 + h], [x0 - h, y1 + h, x0 - h, y0 - h], [x0 + h, y0 + h, x1 - h, y0 + h], [x1 - h, y0 + h, x1 - h, y1 - h], [x1 - h, y1 - h, x0 + h, y1 - h], [x0 + h, y1 - h, x0 + h, y0 + h]].forEach(function (s) { C.ekle(d, { tip: 'line', k: 'DUVAR', x1: s[0], y1: s[1], x2: s[2], y2: s[3] }); }); };
var bol = function (d, x1, y1, x2, y2, t) { var h = t / 2, v = x1 === x2; [-h, h].forEach(function (o) { C.ekle(d, { tip: 'line', k: 'DUVAR', x1: v ? x1 + o : x1, y1: v ? y1 : y1 + o, x2: v ? x2 + o : x2, y2: v ? y2 : y2 + o }); }); };
var kapi = function (d, x, y, w, yon) { var v = yon === 'd'; C.ekle(d, { tip: 'line', k: 'KAPI', x1: x, y1: y, x2: v ? x : x + w, y2: v ? y + w : y }); C.ekle(d, { tip: 'arc', k: 'KAPI', cx: x, cy: y, r: w, a1: v ? 270 : 0, a2: v ? 360 : 90 }); };
var pencere = function (d, x, y, w, yon) { var v = yon === 'd'; [0, 5, 10].forEach(function (o) { C.ekle(d, { tip: 'line', k: 'PENCERE', x1: v ? x + o : x, y1: v ? y : y + o, x2: v ? x + o : x + w, y2: v ? y + w : y + o }); }); };
var yazi = function (d, x, y, m, h) { C.ekle(d, { tip: 'text', k: 'YAZI', x: x, y: y, h: h || 18, m: m }); };
A.sablon = function (tur) {
  var d;
  if (tur === 'ofis') {
    d = C.yeniBelge({ ad: 'Ofis katı (şablon)', profil: 'mimari', ders: 'Mimari Proje' }); duvar(d, 0, 0, 1800, 900, 25);
    bol(d, 600, 0, 600, 420, 10); bol(d, 1200, 0, 1200, 420, 10); bol(d, 0, 420, 1800, 420, 10);
    [100, 700, 1300].forEach(function (x) { kapi(d, x, 420, 90, 'y'); pencere(d, x + 150, 0, 300, 'y'); }); pencere(d, 300, 900, 1200, 'y'); kapi(d, 0, 650, 120, 'd');
    yazi(d, 200, 200, 'ODA 1'); yazi(d, 800, 200, 'ODA 2'); yazi(d, 1400, 200, 'ODA 3'); yazi(d, 700, 650, 'AÇIK OFİS', 30);
  } else if (tur === 'sinif') {
    d = C.yeniBelge({ ad: 'Derslik (şablon)', profil: 'mimari', ders: 'Mimari Proje' }); duvar(d, 0, 0, 800, 700, 25); pencere(d, 100, 0, 600, 'y'); kapi(d, 650, 700, 100, 'y');
    for (var i = 0; i < 3; i++) for (var j = 0; j < 4; j++) C.ekle(d, { tip: 'rect', k: 'MOBILYA', x: 120 + j * 150, y: 180 + i * 130, w: 100, h: 50 });
    C.ekle(d, { tip: 'rect', k: 'MOBILYA', x: 300, y: 600, w: 200, h: 50 }); yazi(d, 280, 330, 'DERSLİK 7 × 8 m', 26);
  } else {
    d = C.yeniBelge({ ad: '2+1 daire (şablon)', profil: 'mimari', ders: 'Mimari Proje' }); duvar(d, 0, 0, 1100, 860, 25);
    bol(d, 380, 0, 380, 860, 10); bol(d, 380, 460, 1100, 460, 10); bol(d, 740, 0, 740, 460, 10); bol(d, 0, 280, 380, 280, 10); bol(d, 240, 0, 240, 280, 10); bol(d, 0, 560, 380, 560, 10);
    kapi(d, 0, 360, 100, 'd'); kapi(d, 380, 350, 90, 'd'); kapi(d, 380, 480, 80, 'd'); kapi(d, 800, 460, 90, 'y'); kapi(d, 60, 280, 80, 'y'); kapi(d, 250, 280, 70, 'y'); kapi(d, 120, 560, 90, 'y');
    pencere(d, 450, 0, 160, 'y'); pencere(d, 820, 0, 160, 'y'); pencere(d, 80, 0, 80, 'y'); pencere(d, 100, 860, 180, 'y'); pencere(d, 500, 860, 450, 'y'); pencere(d, 1100, 560, 180, 'd');
    yazi(d, 450, 220, 'YATAK ODASI 1'); yazi(d, 810, 220, 'YATAK ODASI 2'); yazi(d, 600, 650, 'SALON', 30); yazi(d, 120, 700, 'MUTFAK'); yazi(d, 60, 420, 'HOL'); yazi(d, 40, 130, 'BANYO'); yazi(d, 270, 130, 'KİLER', 14);
  }
  d.aktif = 'DUVAR'; return d;
};

/* ---------------- Öğren köprüsü ---------------- */
var yenile = A.ogrenYenile;
A.ogrenYenile = function () {
  if (yenile) yenile.apply(this, arguments);
  var p = q('#cd-p-ogren'); if (!p || q('.cd-akademi', p)) return;
  var d = D.createElement('div'); d.className = 'cd-akademi'; d.style.cssText = 'margin:12px 0;padding:14px;border-radius:14px;background:linear-gradient(135deg,#1E2C40,#0F1724);color:#E8EEF7;border:1px solid #2C4D7A';
  var ilerle = 0, toplam = 120; try { var c = JSON.parse(localStorage.getItem('acadex.atolye.cadak') || '{}'); ilerle = Object.keys(c).filter(function (k) { return !/^sinav/.test(k) && c[k] >= 70; }).length; } catch (e) { }
  d.innerHTML = '<b style="display:block;font-size:15px;margin-bottom:4px">Acadex Atölye · CAD Akademi</b><p style="margin:0 0 10px;font-size:13px;color:#C9D6E8">Komutları adım adım, hoca anlatımıyla ve görev kontrolüyle öğren. İlerlemen: <b>' + ilerle + ' modül</b> tamamlandı.</p><a href="atolye/index.html#cadakademi" target="_blank" rel="noopener" class="cd-btn pri" style="display:inline-block;text-decoration:none">Akademi’de çalış ↗</a>';
  p.insertBefore(d, p.firstChild);
};
if (q('#cd-p-ogren') && !q('#cd-p-ogren').hidden) A.ogrenYenile();
})();
