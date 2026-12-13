/* ===================== ACADEX CAD · ACADIA ÇİZİM AJANI (13.12.2026) =====================
   Acadia öğrencinin projesinde KOMUT GİREREK çizer: istek → plan (komut satırları + tıklamalar) → oynatıcı.
   Oynatıcı her satırı komut satırına harf harf yazar ve K.girdi ile çalıştırır; tıklama gereken adımlarda
   (KAPI, PENCERE, MAHAL) komutun kendi tikEkran'ını çağırır. Öğrenci izler, Durdur / Hızlı / Hepsini geri al.
   Geometri yerel ve deterministik planlayıcıdan gelir (dil modeli koordinat üretmez); her adım normal komut
   olduğu için geri alınabilir ve "Çizimimi kontrol et" / YONETMELIK denetiminden geçer.
   Planlayıcılar: oda (G×D duvar), kolon ızgarası, seçili/son duvara pencere-kapı, PROJE TASLAĞI (n+1 daire:
   dış duvar, bölmeler, kapılar, pencereler, mahal adları, sonunda yönetmelik kontrolü).
   Giriş: Acadia sohbeti ("3+1 120 m² daire taslağı çiz", "6x4 m oda çiz", "4x3 kolon 5 m aralıkla",
   "seçili duvara 150 cm pencere") ve CIZDIR komutu. Test tests/acadia-ciz.js */
(function () {
'use strict';
var C = window.CAD, U = window.CUI, K = window.CKOM, A = window.CAPP, D = document, W = window;
if (!C || !U || !K || !A) return;
var X = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var AJ = W.CACIZ = {};
var cmB = function (v) { return Math.round(v * 10 / (C.BIRIM[U.d.birim] || C.BIRIM.mm).k * 100) / 100; };
var nk = function (x, y) { return cmB(x) + ';' + cmB(y); };

/* ---------------- planlayıcılar (cm cinsinden; satırlar belge birimine çevrilir) ----------------
   adım: 'METİN' (komut satırı) | {tik:[x,y]} (cm) | {mahal:[x,y], ad} | {not:'açıklama'} */
var oda = function (x0, y0, w, h, t) { return [{ not: 'Dış duvarlar ' + (w / 100) + ' × ' + (h / 100) + ' m, ' + t + ' cm' }, 'DUVAR', 'K' + t, nk(x0, y0), nk(x0 + w, y0), nk(x0 + w, y0 + h), nk(x0, y0 + h), 'KAPAT']; };
var duvar = function (pts, t, not) { var a = [{ not: not }, 'DUVAR', 'K' + t]; pts.forEach(function (p) { a.push(nk(p[0], p[1])); }); a.push(''); return a; };
var acik = function (tip, gen, p, taraf, not) { var a = [{ not: not }, tip, String(gen), { tik: p }]; if (tip === 'KAPI') a.push({ tik: taraf }); return a; };
var mahal = function (p, ad) { return [{ not: 'Mahal: ' + ad }, 'MAHAL', { mahal: p, ad: ad }]; };

AJ.planOda = function (w, h, t, x0, y0) { return { ad: 'Oda ' + w / 100 + ' × ' + h / 100 + ' m', adim: oda(x0, y0, w, h, t || 20), kutu: [x0, y0, x0 + w, y0 + h] }; };
AJ.planKolon = function (nx, ny, ara, x0, y0, b) {
  var a = [{ not: nx + ' × ' + ny + ' kolon, ' + ara / 100 + ' m aralık' }, 'KOLON', b || '40x40'];
  for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) a.push(nk(x0 + i * ara, y0 + j * ara));
  a.push(''); return { ad: 'Kolon ızgarası', adim: a, kutu: [x0, y0, x0 + (nx - 1) * ara, y0 + (ny - 1) * ara] };
};
/* PROJE TASLAĞI: n yatak odası + salon + mutfak + banyo + hol. Dikdörtgen kabuk, arka bantta yatak odaları ve banyo,
   ortada 120 cm hol, önde salon + mutfak. Ölçüler 5 cm'e yuvarlanır. Sonuç bir TASLAKTIR: öğrenci düzenler. */
AJ.planTaslak = function (n, alan, x0, y0) {
  n = Math.max(1, Math.min(5, n | 0)); alan = Math.max(45, Math.min(300, alan || (40 + 25 * n)));
  var r5 = function (v) { return Math.round(v / 5) * 5; };
  var Wd = r5(Math.sqrt(alan * 1.5) * 100), Dd = r5(alan * 10000 / Wd), hol = 120, Db = r5(Dd * .44), Df = Dd - Db - hol, ban = Math.min(260, r5(Wd * .2));
  var a = [], rooms = [], wb = r5((Wd - ban) / n);
  a = a.concat(oda(x0, y0, Wd, Dd, 25));
  /* arka bant: yatak odaları + banyo; hol duvarları */
  a = a.concat(duvar([[x0, y0 + Db], [x0 + Wd, y0 + Db]], 10, 'Hol duvarı (arka)'));
  a = a.concat(duvar([[x0, y0 + Db + hol], [x0 + Wd, y0 + Db + hol]], 10, 'Hol duvarı (ön)'));
  for (var i = 1; i <= n; i++) a = a.concat(duvar([[x0 + i * wb, y0], [x0 + i * wb, y0 + Db]], 10, 'Bölme'));
  var sal = r5(Wd * .6);
  a = a.concat(duvar([[x0 + sal, y0 + Db + hol], [x0 + sal, y0 + Dd]], 10, 'Salon–mutfak bölmesi'));
  for (var k = 0; k < n; k++) rooms.push({ ad: 'YATAK ODASI ' + (k + 1), x: x0 + k * wb, y: y0, w: wb, h: Db, kapi: 'arka', pen: Math.min(150, r5(wb * .5)) });
  rooms.push({ ad: 'BANYO', x: x0 + n * wb, y: y0, w: Wd - n * wb, h: Db, kapi: 'arka', pen: 60 });
  rooms.push({ ad: 'SALON', x: x0, y: y0 + Db + hol, w: sal, h: Df, kapi: 'on', pen: Math.min(240, r5(sal * .45)) });
  rooms.push({ ad: 'MUTFAK', x: x0 + sal, y: y0 + Db + hol, w: Wd - sal, h: Df, kapi: 'on', pen: Math.min(150, r5((Wd - sal) * .45)) });
  rooms.forEach(function (r) {
    var cx = r.x + r.w / 2, kg = r.ad === 'BANYO' ? 80 : 90;
    if (r.kapi === 'arka') a = a.concat(acik('KAPI', kg, [cx, y0 + Db], [cx, y0 + Db - 40], r.ad + ' kapısı'));
    else a = a.concat(acik('KAPI', kg, [cx, y0 + Db + hol], [cx, y0 + Db + hol + 40], r.ad + ' kapısı'));
    var wy = r.kapi === 'arka' ? y0 : y0 + Dd; a = a.concat(acik('PENCERE', r.pen, [cx, wy], null, r.ad + ' penceresi'));
  });
  a = a.concat(acik('KAPI', 100, [x0 + Wd, y0 + Db + hol / 2], [x0 + Wd - 40, y0 + Db + hol / 2], 'Giriş kapısı'));
  rooms.forEach(function (r) { a = a.concat(mahal([r.x + r.w / 2, r.y + r.h / 2], r.ad)); });
  a.push({ not: 'Yönetmelik kontrolü' }, 'YONETMELIK');
  return { ad: n + '+1 daire taslağı (~' + Math.round(Wd * Dd / 10000) + ' m² brüt)', adim: a, kutu: [x0, y0, x0 + Wd, y0 + Dd], odalar: rooms };
};

/* ---------------- boş yer ---------------- */
var bosYer = function () { var d = U.d; if (!d.v.length) return [0, 0]; var k = C.G.kapsam(d), f = (C.BIRIM[d.birim] || C.BIRIM.mm).k / 10; return [Math.round(k[2] * f + 300), Math.round(k[1] * f)]; };

/* ---------------- doğal dil → plan ---------------- */
var kucuk = function (s) { return String(s || '').toLocaleLowerCase('tr'); };
var sayi = function (s) { return parseFloat(String(s).replace(',', '.')); };
var uzunluk = function (v, birim) { return /^m$|metre/.test(birim || 'm') && v < 100 ? v * 100 : v; };
AJ.anla = function (metin) {
  var t = kucuk(metin), m, o = bosYer();
  if (!/çiz|ciz|koy|yerleştir|ekle|oluştur|kur|taslak/.test(t)) return null;
  if (/detay|kesit/.test(t)) return null; /* detay isteği: cad-detay.js */
  if ((m = /(\d)\s*\+\s*1/.exec(t)) || /daire taslağı|plan taslağı|kat planı taslağı|ev planı/.test(t)) {
    var n = m ? +m[1] : 2, al = (/(\d{2,3})\s*(?:m2|m²|metrekare)/.exec(t) || [])[1];
    return AJ.planTaslak(n, al ? +al : null, o[0], o[1]);
  }
  if ((m = /(\d+)\s*[x×*]\s*(\d+)\s*kolon/.exec(t))) { var ar = /(\d+(?:[.,]\d+)?)\s*(m|cm)\s*aral/.exec(t), ara = ar ? uzunluk(sayi(ar[1]), ar[2]) : 500, bo = (/(\d{2})\s*[x×]\s*(\d{2})\s*cm/.exec(t) || []); return AJ.planKolon(+m[1], +m[2], ara, o[0], o[1], bo[1] ? bo[1] + 'x' + bo[2] : null); }
  if ((m = /(\d+(?:[.,]\d+)?)\s*[x×*]\s*(\d+(?:[.,]\d+)?)\s*(m|cm)?\s*(?:lık|lik|luk|lük)?\s*(?:oda|mekân|mekan|duvar|hacim)/.exec(t))) {
    var kal = (/(\d{1,2})\s*cm\s*(?:kalın|duvar)/.exec(t) || [])[1];
    return AJ.planOda(uzunluk(sayi(m[1]), m[3]), uzunluk(sayi(m[2]), m[3]), kal ? +kal : 20, o[0], o[1]);
  }
  if ((m = /(pencere|kapı|kapi)/.exec(t))) {
    var g = (/(\d{2,3})\s*cm/.exec(t) || [])[1], v = hedefDuvar(); if (!v) return { hata: 'Önce bir duvar seç ya da çiz; pencereyi/kapıyı ona koyarım.' };
    var f = (C.BIRIM[U.d.birim] || C.BIRIM.mm).k / 10, p = v.p, i = 0, L = 0; for (var j = 0; j < p.length - 1; j++) { var l = Math.hypot(p[j + 1][0] - p[j][0], p[j + 1][1] - p[j][1]); if (l > L) { L = l; i = j; } }
    var mx = (p[i][0] + p[i + 1][0]) / 2 * f, my = (p[i][1] + p[i + 1][1]) / 2 * f, tip = m[1] === 'pencere' ? 'PENCERE' : 'KAPI';
    var nx = -(p[i + 1][1] - p[i][1]) / (L || 1), ny = (p[i + 1][0] - p[i][0]) / (L || 1);
    return { ad: (tip === 'PENCERE' ? 'Pencere ' : 'Kapı ') + (g || (tip === 'PENCERE' ? 120 : 90)) + ' cm', adim: acik(tip, g ? +g : (tip === 'PENCERE' ? 120 : 90), [mx, my], [mx + nx * 40, my + ny * 40], 'Seçili/son duvarın ortası'), kutu: [mx - 200, my - 200, mx + 200, my + 200] };
  }
  return null;
};
var hedefDuvar = function () { var d = U.d, s = (U.sec || []).map(function (id) { return C.bul(d, id); }).filter(function (v) { return v && v.tip === 'duvar'; })[0]; if (s) return s; for (var i = d.v.length - 1; i >= 0; i--) if (d.v[i].tip === 'duvar') return d.v[i]; return null; };

/* ---------------- oynatıcı ---------------- */
var calisan = null;
AJ.oynat = function (plan, o) {
  o = o || {}; if (calisan) calisan.dur();
  var gir = D.querySelector('#cd-girdi'), adim = plan.adim, i = 0, hiz = o.hiz || 260, durdu = false, s0 = C.surum || 0, kart = o.kart || null;
  var f = (C.BIRIM[U.d.birim] || C.BIRIM.mm).k / 10, bb = plan.kutu;
  if (bb && U.yakinlas) U.yakinlas([bb[0] / f, bb[1] / f, bb[2] / f, bb[3] / f], 1.35);
  if (K.iptal) K.iptal(true);
  var satirBoya = function () { if (!kart) return; [].forEach.call(kart.querySelectorAll('[data-aj-i]'), function (li) { var k = +li.getAttribute('data-aj-i'); li.className = k < i ? 'bitti' : k === i ? 'simdi' : ''; }); var b = kart.querySelector('[data-aj-say]'); if (b) b.textContent = Math.min(i, adim.length) + ' / ' + adim.length; };
  var yaz = function (metin, bitince) {
    if (!gir || hiz < 80) { bitince(); return; } var n = 0; gir.value = '';
    var t = setInterval(function () { if (durdu) { clearInterval(t); return; } n++; gir.value = metin.slice(0, n); if (n >= metin.length) { clearInterval(t); setTimeout(bitince, 60); } }, Math.max(12, Math.min(40, hiz / 8)));
  };
  var bir = function () {
    if (durdu) return; satirBoya();
    if (i >= adim.length) { calisan = null; if (gir) gir.value = ''; var n = (C.surum || 0) - s0; if (o.bitti) o.bitti(n); return; }
    var a = adim[i++];
    try {
      if (a && a.not != null) { K.logCb && K.logCb('Acadia · ' + a.not, 'bilgi'); setTimeout(bir, hiz / 3); return; }
      if (typeof a === 'string') { yaz(a, function () { if (gir) gir.value = ''; K.girdi(a); setTimeout(bir, hiz); }); return; }
      if (a.tik) { var p = [a.tik[0] / f, a.tik[1] / f], ak = K.aktif; if (ak && ak.tikEkran) ak.tikEkran([U.sx(p[0]), U.sy(p[1])], p); else if (ak && ak.nokta) ak.nokta(p); U.ciz(); setTimeout(bir, hiz); return; }
      if (a.mahal) { var q = [a.mahal[0] / f, a.mahal[1] / f], m0 = A.mahalAc; A.mahalAc = function (o2, ok) { ok({ ad: a.ad, no: o2.no, zemin: '' }); };
        try { var ak2 = K.aktif; if (ak2 && ak2.tikEkran) ak2.tikEkran([U.sx(q[0]), U.sy(q[1])], q); } finally { A.mahalAc = m0; } if (K.aktif && K.aktif.ad === 'MAHAL' && K.iptal) K.iptal(true); setTimeout(bir, hiz); return; }
    } catch (e) { K.logCb && K.logCb('Acadia adımı atladı: ' + e.message, 'hata'); }
    setTimeout(bir, hiz);
  };
  calisan = { dur: function () { durdu = true; calisan = null; if (K.iptal) K.iptal(true); if (gir) gir.value = ''; }, hizli: function () { hiz = 40; }, geri: function () { var n = (C.surum || 0) - s0; this.dur(); for (var k = 0; k < n; k++) A.geriAl(); } };
  bir(); return calisan;
};

/* ---------------- Acadia sohbeti ---------------- */
AJ.kart = function (plan) {
  var Y = W.CACADIA, mesaj = Y && (Y.mesaj || (Y.hibrit && Y.hibrit.mesaj)); if (!mesaj) return null;
  var satir = []; plan.adim.forEach(function (a, i) { var m = typeof a === 'string' ? (a === '' ? '↵' : a) : a.tik ? 'tık ' + a.tik.map(Math.round).join(';') : a.mahal ? 'MAHAL → ' + a.ad : null; if (a && a.not != null) m = '— ' + a.not; if (m) satir.push('<li data-aj-i="' + i + '"><code>' + X(m) + '</code></li>'); });
  return mesaj('a', '<b>' + X(plan.ad) + '</b> · komutları sırayla yazıp çiziyorum <span class="k" data-aj-say>0 / ' + plan.adim.length + '</span>' +
    '<ol class="aj-l">' + satir.join('') + '</ol><div class="cd-row"><button type="button" class="cd-btn ince" data-aj="dur">Durdur</button><button type="button" class="cd-btn ince" data-aj="hizli">Hızlı</button><button type="button" class="cd-btn ince" data-aj="geri">Hepsini geri al</button></div>');
};
var stil = function () { if (D.getElementById('aj-stil')) return; var s = D.createElement('style'); s.id = 'aj-stil';
  s.textContent = '.aj-l{max-height:180px;overflow:auto;margin:6px 0;padding-left:20px;font-size:12px}.aj-l li{opacity:.55}.aj-l li.simdi{opacity:1;font-weight:700;color:#2F6BFF}.aj-l li.bitti{opacity:.85}.aj-l li.bitti code::after{content:" ✓";color:#1F9D63}';
  D.head.appendChild(s); };
AJ.calistir = function (plan) {
  stil(); if (W.CACW && W.CACW.ac && W.CACW.acikMi && !W.CACW.acikMi()) W.CACW.ac(false);
  var kart = AJ.kart(plan), Y = W.CACADIA, mesaj = Y && (Y.mesaj || (Y.hibrit && Y.hibrit.mesaj));
  var o = AJ.oynat(plan, { kart: kart, bitti: function (n) { if (mesaj) mesaj('a', 'Bitti: ' + n + ' adım çizildi, her biri tek tek geri alınabilir.' + (plan.odalar ? '<br><span class="cd-not">Bu bir TASLAKTIR: oda boyutlarını yönetmelik ve programına göre sen düzenle. Sonraki adım için "Çizimimi kontrol et" ya da salona pencere detayı iste.</span>' : '')); } });
  if (kart) kart.addEventListener('click', function (e) { var b = e.target.closest('[data-aj]'); if (!b || !o) return; var k = b.getAttribute('data-aj'); if (k === 'dur') o.dur(); else if (k === 'hizli') o.hizli(); else if (k === 'geri') o.geri(); });
  return o;
};
var bagla = function () {
  var Y = W.CACADIA; if (!Y || !Y.gonder || Y._aj) return; Y._aj = true; var g0 = Y.gonder;
  Y.gonder = function (t) {
    var p = AJ.anla(t); if (!p) return g0.apply(Y, arguments);
    var mesaj = Y.mesaj || (Y.hibrit && Y.hibrit.mesaj); if (mesaj) mesaj('o', X(t));
    if (p.hata) { if (mesaj) mesaj('a', X(p.hata)); return; }
    AJ.calistir(p);
  };
};
var TN = (K.ic && K.ic.tanimla) || K.tanimla; if (TN) TN({ ad: 'CIZDIR', tr: 'Acadia ile çizdir', kisa: ['ACADIACIZ', 'AJAN'], grup: 'mimari', aciklama: 'İsteğini yaz: Acadia komutları sırayla girerek çizer (oda, kolon ızgarası, pencere/kapı, n+1 daire taslağı).', satir: 'CIZDIR → 3+1 110 m² daire taslağı çiz', adimlar: ['İsteğini yaz', 'Acadia komutları sırayla çalıştırır', 'Durdur / geri al'],
  basla: function (c) { c.istem('Acadia\'ya ne çizdirelim? (ör. 3+1 110 m² daire taslağı, 6x4 m oda, 4x3 kolon 5 m aralık)'); c.serbestMetin = function () { return true; };
    c.deger = function (t) { var p = AJ.anla(/çiz|koy|ekle|taslak/.test(kucuk(t)) ? t : t + ' çiz'); c.bitir(); if (!p || p.hata) { K.logCb((p && p.hata) || 'Bunu anlayamadım. Örnek: "3+1 110 m² daire taslağı".', 'hata'); return true; } setTimeout(function () { AJ.calistir(p); }, 0); return true; }; } });
if (W.CSERIT && W.CSERIT.SERIT && W.CSERIT.SERIT.detay) { W.CSERIT.SERIT.detay[1].push(['Çizim ajanı', [{ fn: function () { K.basla('CIZDIR'); var g = D.querySelector('#cd-girdi'); if (g) g.focus(); }, ad: 'Acadia ile çizdir', ik: null }], []]); if (W.CSERIT.ciz) W.CSERIT.ciz(); }
bagla(); setTimeout(bagla, 0);
})();
