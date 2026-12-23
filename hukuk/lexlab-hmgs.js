/* ===================== LexLab HMGS MERKEZİ v2 (07.12.2026) =====================
   Eski G.hmgs'in yerine geçer. Aynı kayıt nesnesini (K.hm: gecmis, kutu, neden, gorulen, plan) kullanır; eski denemeler korunur.
   · Soru bankası: index.html L.HMGS2 + lexlab-hmgs-veri.js L.HMGS_EK + 22 ders paketindeki konu soruları (HMGS dersine eşlenir)
   · Sahneler: pano (geri sayım, tahmini puan, ders hakimiyet haritası), sınav salonu (kitapçık + optik form + süre halkası),
     sonuç (puan göstergesi, radar, net çubukları, hız şeridi, yanlış etiketleme), animasyonlu çözüm, analiz, akıllı plan,
     yanlış defteri, hâkim-savcı modu (yazılı simülasyon, mülakat kurulu, klasik yazılı).
   Hareket azaltma tercihinde (G.RM / ek-az) animasyonlar kapanır. Vanilla JS. */
(function () {
'use strict';
var G = window.LX; if (!G || !G.L || !G.K) return;
var L = G.L, K = G.K, D = document, $ = G.$, $$ = G.$$, X = G.X;
var A = L.HMGS_AYAR, HS = L.HSY_AYAR;
if (!A) return;
var eskiHmgs = G.hmgs;

/* ---------------- kayıt ---------------- */
var HM = K.hm = K.hm || G.ls.get('hm', { gecmis: [], kutu: {}, neden: {}, gorulen: {}, plan: {} });
['kutu', 'neden', 'gorulen', 'plan', 'ayar', 'seri', 'isaret'].forEach(function (k) { if (!HM[k] || typeof HM[k] !== 'object') HM[k] = {}; });
if (!Array.isArray(HM.gecmis)) HM.gecmis = [];
HM.hsy = HM.hsy || { deneme: [], mulakat: [], klasik: {}, gygk: 14 };
var kaydet = function () { HM.gecmis = HM.gecmis.slice(-60); HM.hsy.deneme = HM.hsy.deneme.slice(-20); HM.hsy.mulakat = HM.hsy.mulakat.slice(-20); G.ls.set('hm', HM); G.kaydet(); };
var GUN = 864e5, ARALIK = [0, 1, 3, 7, 14];
var RM = function () { return !!(G.RM || D.body.classList.contains('ek-az')); };
var NEDEN = [['bilgi', 'Bilmiyordum', '#B3262E'], ['kavram', 'Kavramları karıştırdım', '#8E4FA0'], ['tuzak', 'Çeldiriciye düştüm', '#C46A1C'], ['dikkat', 'Dikkatsizlik', '#2F6FA8'], ['sure', 'Süre baskısı', '#5D6B4E']];
var NEDEN_AD = {}; NEDEN.forEach(function (n) { NEDEN_AD[n[0]] = n; }); NEDEN_AD.uygulama = ['uygulama', 'Normu yanlış uyguladım', '#8E4FA0'];
var harf = 'ABCDE';
var oran = function (a, b) { return b ? Math.round(a / b * 100) : 0; };
var sinif = function (o) { return o >= 70 ? 'iyi' : o >= 50 ? 'orta' : 'zay'; };
var sureYaz = function (sn) { sn = Math.max(0, Math.round(sn)); var s = Math.floor(sn / 3600), d = Math.floor(sn % 3600 / 60), k = sn % 60; return (s ? s + ':' + ('0' + d).slice(-2) : d) + ':' + ('0' + k).slice(-2); };
var gunKey = function (t) { var d = new Date(t || Date.now()); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
var karistir = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
var nf = function (n) { return G.nf ? G.nf(n) : String(n); };
var olumsuz = function (s) { return /(değildir|yanlıştır|yanlış olan|aykırıdır|söylenemez|sayılmaz|aranmaz|ileri sürülemez|hangisi .{0,40}değil)/i.test(s); };

/* ders adları, ağırlıklar ve renkler */
var DERSLER = A.dagilim.map(function (x) { return { id: x[0], ad: x[1], w: x[2] }; });
var DA = {}; DERSLER.forEach(function (d) { DA[d.id] = d; });
var RENK = { medeni: '#7A1F2B', borclar: '#9C3442', ticaret: '#B4632A', hmk: '#C99A2E', ceza: '#3E3A7A', cmk: '#5A56A0', anayasa: '#2F5A46', aym: '#4F7D63', idare: '#2F6FA8', iyuk: '#5B8FC2', icra: '#8A5A2B', is: '#5D6B4E', vergi: '#6E5A8E', vuk: '#8E7AB0', avukatlik: '#7D3C5A', felsefe: '#4C5B6B', tarih: '#9A7B4F', mil: '#2B7A7A', mohuk: '#3F9393', kamu: '#6B6B3A' };
var dersAd = function (id) { return (DA[id] && DA[id].ad) || id; };
var dersRenk = function (id) { return RENK[id] || '#7A1F2B'; };

/* ---------------- soru bankası ---------------- */
var BANKA = [], IDX = {}, HAZIR = false;
var hash = function (s) { var h = 5381; s = String(s); for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
var PAKET_DERS = { medeni: 'medeni', miras: 'medeni', esya: 'medeni', borclar: 'borclar', borclarozel: 'borclar', ticaret: 'ticaret', hmk: 'hmk', icra: 'icra', ceza: 'ceza', cezaozel: 'ceza', cmk: 'cmk', anayasa: 'anayasa', insan: 'anayasa', idare: 'idare', is: 'is', vergi: 'vergi', avukatlik: 'avukatlik', felsefe: 'felsefe', aym: 'aym', iyuk: 'iyuk', vuk: 'vuk', tarih: 'tarih', mil: 'mil', mohuk: 'mohuk', kamu: 'kamu' };
var konuDers = function (pid, ad) {
  ad = ad || '';
  if (pid === 'anayasa' && /Osmanlı/.test(ad)) return 'tarih';
  if (pid === 'anayasa' && /(Anayasacılık|Hükümet sistemleri)/.test(ad)) return 'kamu';
  if (pid === 'insan' && /bireysel başvuru/i.test(ad)) return 'aym';
  if (pid === 'insan' && /Uluslararası koruma/.test(ad)) return 'mil';
  if (pid === 'cevre' && /Uluslararası/.test(ad)) return 'mil';
  if (pid === 'vergi' && /(inceleme|tarh|Uzlaşma|suç|tahsil)/i.test(ad)) return 'vuk';
  return PAKET_DERS[pid] || null;
};
var ekle = function (q) { if (!q || IDX[q.id] || !q.o || q.o.length < 2) return; IDX[q.id] = q; BANKA.push(q); };
var bankaKur = function () {
  BANKA = []; IDX = {};
  (L.HMGS2 || []).forEach(function (q) { if (!q.eski) { q.kaynak = q.kaynak || 'hmgs'; ekle(q); } });
  (L.HMGS_EK || []).forEach(function (q) { q.kaynak = 'ek'; ekle(q); });
  (L.DERS2 || []).forEach(function (d) {
    (d.kitap || []).forEach(function (b) { (b.k || []).forEach(function (k) {
      var ders = konuDers(d.id, k.ad); if (!ders || !DA[ders]) return;
      var m0 = (k.m || [])[0], dayanak = Array.isArray(m0) ? m0[0] : (m0 || '');
      (k.t || []).forEach(function (t) {
        if (!t || !t[1] || t[1].length < 3) return;
        var s = String(t[0]);
        ekle({ id: 'p' + hash(d.id + '|' + s), ders: ders, konu: k.ad, z: s.length > 150 ? 3 : s.length > 75 ? 2 : 1, tur: s.length > 120 ? 'olay' : 'bilgi', s: s, o: t[1], d: t[2], a: t[3] || '', k: dayanak, kaynak: 'paket', paket: d.id, kid: k.id, ref: k });
      });
    }); });
  });
  HAZIR = true;
};
var qBul = function (id) { return IDX[id] || null; };
var bankaHazirla = function (cb) {
  if (HAZIR) return cb();
  var bitti = function () { try { bankaKur(); } catch (e) { setTimeout(function () { throw e; }); HAZIR = true; } cb(); };
  if (G.paketHepsi) G.paketHepsi(bitti); else bitti();
};
var dersHavuz = function (id) { return BANKA.filter(function (q) { return q.ders === id; }); };
/* görülmeyen ve uzun süredir görülmeyen önce */
var sec = function (havuz, n) { return karistir(havuz).sort(function (a, b) { return (HM.gorulen[a.id] || 0) - (HM.gorulen[b.id] || 0); }).slice(0, n); };
var dagilimSec = function (dag, olcek) {
  var out = [];
  dag.forEach(function (x) { var n = Math.max(1, Math.round(x[1] * (olcek || 1))); out = out.concat(sec(dersHavuz(x[0]), n)); });
  return out;
};
var hmgsDag = function () { return DERSLER.map(function (d) { return [d.id, d.w]; }); };
/* toplam N soruyu resmî ağırlıklara en büyük kalan yöntemiyle dağıt */
var dagilimN = function (N) {
  var top = 0; DERSLER.forEach(function (d) { top += d.w; });
  var r = DERSLER.map(function (d) { var e = d.w * N / top; return { id: d.id, n: Math.floor(e), k: e - Math.floor(e) }; }), kalan = N - r.reduce(function (s, x) { return s + x.n; }, 0);
  r.slice().sort(function (a, b) { return b.k - a.k || Math.random() - .5; }).slice(0, kalan).forEach(function (x) { x.n++; });
  var out = []; r.forEach(function (x) { if (x.n) out = out.concat(sec(dersHavuz(x.id), x.n)); });
  return out;
};

/* ---------------- istatistik ---------------- */
var tumCevaplar = function () { var o = []; HM.gecmis.forEach(function (g) { (g.c || []).forEach(function (c) { var q = qBul(c.id); if (q) o.push({ q: q, c: c, g: g }); }); }); return o; };
var dersIstat = function () {
  var d = {}; tumCevaplar().forEach(function (x) { if (x.c.s == null || x.c.s < 0) return; var k = d[x.q.ders] = d[x.q.ders] || { d: 0, n: 0, ms: 0, konu: {} }; k.n++; k.ms += x.c.ms || 0; var ok = x.c.s === x.q.d; if (ok) k.d++; var kk = k.konu[x.q.konu] = k.konu[x.q.konu] || [0, 0]; kk[1]++; if (ok) kk[0]++; });
  return d;
};
/* tahmini HMGS puanı: ders başarı oranları (az veride %50'ye çekilir) × resmî ağırlık */
var tahmin = function (st) {
  st = st || dersIstat(); var top = 0, guven = 0;
  DERSLER.forEach(function (d) { var k = st[d.id], p = k ? (k.d + 2.5) / (k.n + 5) : 0.5; top += d.w * p; guven += Math.min(1, (k ? k.n : 0) / 20) * d.w; });
  return { puan: Math.round(top / 120 * 100), guven: Math.round(guven / 120 * 100) };
};
var tekrarBekleyen = function () { var n = Date.now(); return Object.keys(HM.kutu).filter(function (id) { return HM.kutu[id].t <= n && qBul(id); }); };
var kutuGuncelle = function (id, ok) {
  var k = HM.kutu[id];
  if (!ok) HM.kutu[id] = { k: 1, t: Date.now() + ARALIK[1] * GUN };
  else if (k) { if (k.k >= 4) delete HM.kutu[id]; else HM.kutu[id] = { k: k.k + 1, t: Date.now() + ARALIK[k.k + 1] * GUN }; }
};
var seriEkle = function (n) { var g = gunKey(); HM.seri[g] = (HM.seri[g] || 0) + (n || 1); };
var seriGun = function () { var s = 0, t = Date.now(); if (!HM.seri[gunKey(t)]) t -= GUN; while (HM.seri[gunKey(t)]) { s++; t -= GUN; } return s; };
var bugun = function () { return HM.seri[gunKey()] || 0; };
var sinavTarih = function () { var t = HM.ayar.tarih ? new Date(HM.ayar.tarih + 'T10:15:00') : null; return t && !isNaN(t) ? t : null; };
var kalanGun = function () { var t = sinavTarih(); return t ? Math.ceil((t - Date.now()) / GUN) : null; };

/* ---------------- küçük görsel yardımcılar ---------------- */
/* yarım daire gösterge: oran 0-100, baraj işareti */
var gosterge = function (p, baraj, etiket, cls) {
  var r = 80, uz = Math.PI * r, d = uz * (1 - Math.max(0, Math.min(100, p)) / 100), bA = Math.PI * (1 - (baraj || 70) / 100), bx = 100 + Math.cos(bA) * r, by = 100 - Math.sin(bA) * r;
  return '<div class="hm-gst ' + (cls || '') + '" style="--uz:' + uz.toFixed(1) + ';--d:' + d.toFixed(1) + '"><svg viewBox="0 0 200 116" aria-hidden="true"><path class="hm-gst-z" d="M20 100 A80 80 0 0 1 180 100"/><path class="hm-gst-y ' + sinif(p) + '" d="M20 100 A80 80 0 0 1 180 100"/>' +
    '<line class="hm-gst-b" x1="' + (100 + Math.cos(bA) * 66).toFixed(1) + '" y1="' + (100 - Math.sin(bA) * 66).toFixed(1) + '" x2="' + (100 + Math.cos(bA) * 96).toFixed(1) + '" y2="' + (100 - Math.sin(bA) * 96).toFixed(1) + '"/><text class="hm-gst-bt" x="' + bx.toFixed(1) + '" y="' + (by - 18).toFixed(1) + '">' + (baraj || 70) + '</text></svg>' +
    '<b class="hm-say" data-say="' + p + '">' + (RM() ? p : 0) + '</b><small>' + X(etiket || '') + '</small></div>';
};
var sayacBaslat = function (kap) {
  $$('[data-say]', kap).forEach(function (el) {
    var hedef = +el.getAttribute('data-say'), son = el.getAttribute('data-son') || '';
    if (RM()) { el.textContent = hedef + son; return; }
    var t0 = performance.now(), dur = 1100;
    var adim = function (t) { var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(hedef * e) + son; if (k < 1) requestAnimationFrame(adim); };
    requestAnimationFrame(adim);
  });
};
/* halka: oran 0-1 */
var halka = function (o, ic, cls) { var r = 26, c = 2 * Math.PI * r; return '<span class="hm-hlk ' + (cls || '') + '"><svg viewBox="0 0 64 64" aria-hidden="true"><circle class="z" cx="32" cy="32" r="' + r + '"/><circle class="y" cx="32" cy="32" r="' + r + '" style="stroke-dasharray:' + c.toFixed(1) + ';stroke-dashoffset:' + (c * (1 - Math.max(0, Math.min(1, o)))).toFixed(1) + '"/></svg><b>' + ic + '</b></span>'; };
/* radar: [{ad, v(0-100), v2?}] */
var radar = function (eks) {
  var n = eks.length; if (n < 3) return '';
  var R = 120, cx = 160, cy = 150, nok = function (i, v) { var a = -Math.PI / 2 + i * 2 * Math.PI / n, r = R * v / 100; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
  var poly = function (key) { return eks.map(function (e, i) { var p = nok(i, e[key] || 0); return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); };
  var s = '<svg class="hm-radar" viewBox="0 0 320 300" role="img" aria-label="Ders başarı radarı">';
  [25, 50, 70, 100].forEach(function (v) { s += '<polygon class="hm-r-ag' + (v === 70 ? ' b' : '') + '" points="' + eks.map(function (e, i) { var p = nok(i, v); return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '"/>'; });
  eks.forEach(function (e, i) { var p = nok(i, 100), q = nok(i, 116); s += '<line class="hm-r-e" x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '"/><text class="hm-r-t" x="' + q[0].toFixed(1) + '" y="' + q[1].toFixed(1) + '">' + X(e.kisa || e.ad) + '</text>'; });
  if (eks.some(function (e) { return e.v2 != null; })) s += '<polygon class="hm-r-p2" points="' + poly('v2') + '"/>';
  s += '<polygon class="hm-r-p" style="transform-origin:' + cx + 'px ' + cy + 'px" points="' + poly('v') + '"/>';
  eks.forEach(function (e, i) { var p = nok(i, e.v || 0); s += '<circle class="hm-r-n" style="--i:' + i + '" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.5"/>'; });
  return s + '</svg>';
};
var KISA = { medeni: 'Medeni', borclar: 'Borçlar', ticaret: 'Ticaret', hmk: 'HMK', ceza: 'Ceza', cmk: 'CMK', anayasa: 'Anayasa', aym: 'AYM', idare: 'İdare', iyuk: 'İYUK', icra: 'İcra', is: 'İş', vergi: 'Vergi', vuk: 'VUK', avukatlik: 'Avukatlık', felsefe: 'Felsefe', tarih: 'Tarih', mil: 'Mil. Huk.', mohuk: 'MÖHUK', kamu: 'Kamu' };
/* konfeti */
var konfeti = function (kap) {
  if (RM()) return; var w = D.createElement('div'); w.className = 'hm-konfeti'; w.setAttribute('aria-hidden', 'true');
  var renk = ['#C99A2E', '#7A1F2B', '#2E7D4F', '#2F6FA8', '#F6EBD0'], h = '';
  for (var i = 0; i < 46; i++) h += '<i style="--x:' + (Math.random() * 100).toFixed(1) + '%;--r:' + Math.round(Math.random() * 720 - 360) + 'deg;--g:' + (Math.random() * .6).toFixed(2) + 's;--s:' + (1.6 + Math.random() * 1.4).toFixed(2) + 's;background:' + renk[i % renk.length] + '"></i>';
  w.innerHTML = h; kap.appendChild(w); setTimeout(function () { w.remove(); }, 3600);
};
var yukleniyor = function (M, t) { M.innerHTML = '<div class="hm-yuk"><svg viewBox="0 0 120 90" aria-hidden="true"><g class="hm-tok"><rect x="56" y="10" width="44" height="18" rx="5"/><rect x="74" y="26" width="8" height="40" rx="3"/></g><rect class="hm-tab" x="20" y="70" width="80" height="10" rx="3"/></svg><p>' + X(t || 'Soru bankası hazırlanıyor…') + '</p></div>'; };

/* ===================== ANİMASYONLU ÇÖZÜM ===================== */
/* q: soru, secim: orijinal şık indeksi (yoksa -1), sira: ekrandaki şık sırası [orijinal indeksler] */
var cozumHTML = function (q, secim, sira) {
  sira = sira || q.o.map(function (x, i) { return i; });
  var ok = secim === q.d, ref = q.ref || null, adim = [], el = 0;
  var sec = sira.map(function (i, j) {
    var c = i === q.d ? 'dogru' : 'ele', e = c === 'ele' ? el++ : 0;
    return '<li class="hm-cs ' + c + (i === secim ? ' senin' : '') + '" style="--e:' + e + '"><b>' + harf[j] + '</b><span>' + X(q.o[i]) + '</span>' + (i === secim ? '<em>' + (ok ? 'senin cevabın ✓' : 'senin cevabın') + '</em>' : '') + (c === 'ele' ? '<i class="hm-cizgi"></i>' : '') + '</li>';
  }).join('');
  adim.push(['Soru ne istiyor?', X(dersAd(q.ders)) + ' · ' + X(q.konu) + (olumsuz(q.s) ? '. <mark>Dikkat: olumsuz soru kökü.</mark> Doğru olmayan ifadeyi arıyorsun; dört şık doğru, biri yanlış.' : '. Kökteki anahtar kavramı belirle, sonra kuralı hatırla.')]);
  if (q.k) adim.push(['Dayanak', G.maddeHTML ? G.maddeHTML(q.k) : X(q.k)]);
  if (q.a) adim.push(['Kural', X(q.a)]);
  adim.push(['Sonuç', 'Doğru cevap <b>' + harf[sira.indexOf(q.d)] + ') ' + X(q.o[q.d]) + '</b>' + (ok ? '' : (secim >= 0 ? '. Senin seçtiğin şık bu kuralla bağdaşmıyor.' : '. Bu soruyu boş bıraktın.'))]);
  var ek = '';
  if (ref) {
    var ip = (ref.ipucu || [])[0], tz = (ref.tuzak || [])[0];
    if (ip || tz) ek = '<div class="hm-cz-ek" style="--i:' + (adim.length + 1) + '">' + (ip ? '<p><span>ipucu</span>' + X(ip) + '</p>' : '') + (tz ? '<p class="t"><span>tuzak</span>' + X(tz) + '</p>' : '') + '</div>';
  }
  return '<div class="hm-cz' + (ok ? ' ok' : '') + '" style="--n:' + el + '"><ol class="hm-cs-l">' + sec + '</ol><ol class="hm-adim">' + adim.map(function (a, i) { return '<li style="--i:' + (i + 1) + '"><span>' + (i + 1) + '</span><div><b>' + a[0] + '</b><p>' + a[1] + '</p></div></li>'; }).join('') + '</ol>' + ek +
    (ref && ref.id && q.paket ? '<button type="button" class="lx-btn ince hm-konu-git" data-konu-git="' + X(q.paket) + '|' + X(q.kid) + '">Konu sayfasını aç →</button>' : '') + '</div>';
};
D.addEventListener('click', function (e) {
  var b = e.target.closest('[data-konu-git]'); if (!b) return;
  var p = b.getAttribute('data-konu-git').split('|'); G.kapat(true); if (G.kutuphane) G.kutuphane('ders', { d: p[0], k: p[1] });
});

/* ===================== ANINDA GERİ BİLDİRİMLİ AKIŞ ===================== */
/* öğrenerek çöz ve süresiz testler */
var akis = function (M, sorular, ad, o) {
  o = o || {}; var i = 0, cev = [], t0 = Date.now(), qT = Date.now();
  if (!sorular.length) { M.innerHTML = '<p class="lx-not">Bu seçimle soru bulunamadı.</p>'; return; }
  var ciz = function () {
    if (i >= sorular.length) return bitir();
    var q = sorular[i], sira = karistir(q.o.map(function (x, j) { return j; })); qT = Date.now();
    G.puanYaz((i + 1) + ' / ' + sorular.length);
    M.innerHTML = '<div class="hm-akis" style="--dr:' + dersRenk(q.ders) + '"><div class="hm-ak-ust"><span class="k">' + X(ad) + '</span><div class="hm-ak-bar"><i style="width:' + (i / sorular.length * 100) + '%"></i></div><span>' + (i + 1) + ' / ' + sorular.length + '</span></div>' +
      '<article class="hm-kagit hm-gir"><div class="hm-q-meta"><span class="hm-etk" style="--c:' + dersRenk(q.ders) + '">' + X(dersAd(q.ders)) + '</span><span>' + X(q.konu) + '</span><span class="hm-zor" title="zorluk">' + '●●●'.slice(0, q.z || 1) + '<i>' + '●●●'.slice(q.z || 1) + '</i></span></div>' +
      '<h3 class="hm-kok">' + X(q.s) + '</h3><ol class="hm-sik">' + sira.map(function (oi, j) { return '<li><button type="button" data-c="' + oi + '"><b>' + harf[j] + '</b><span>' + X(q.o[oi]) + '</span></button></li>'; }).join('') + '</ol><div class="hm-ak-g" aria-live="polite"></div></article></div>';
    $$('[data-c]', M).forEach(function (b) { b.onclick = function () { cevapla(q, +b.getAttribute('data-c'), sira); }; });
    var ilk = $('[data-c]', M); if (ilk) ilk.focus({ preventScroll: true });
  };
  var cevapla = function (q, c, sira) {
    var ok = c === q.d; HM.gorulen[q.id] = Date.now(); kutuGuncelle(q.id, ok); seriEkle(1);
    cev.push({ id: q.id, s: c, ms: Date.now() - qT });
    var kag = $('.hm-kagit', M); kag.classList.add(ok ? 'hm-iyi' : 'hm-zay');
    $('.hm-sik', M).hidden = true;
    var g = $('.hm-ak-g', M);
    g.innerHTML = '<div class="hm-sonuc-b ' + (ok ? 'iyi' : 'zay') + '"><b>' + (ok ? 'Doğru' : 'Yanlış') + '</b>' + (ok ? '' : '<span>Neden yanlış yaptın?</span><div class="hm-ned">' + NEDEN.map(function (n) { return '<button type="button" data-ned="' + n[0] + '" style="--c:' + n[2] + '">' + n[1] + '</button>'; }).join('') + '</div>') + '</div>' +
      cozumHTML(q, c, sira) +
      '<div class="lx-row hm-ak-alt">' + (o.ogren ? '<button type="button" class="lx-btn" data-benzer>Benzer soru ekle</button>' : '') + '<button type="button" class="lx-btn pri" data-sonraki>' + (i < sorular.length - 1 ? 'Sonraki soru →' : 'Sonuçları gör →') + '</button></div>';
    $$('[data-ned]', g).forEach(function (b) { b.onclick = function () { HM.neden[q.id] = b.getAttribute('data-ned'); $$('[data-ned]', g).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); kaydet(); }; });
    $('[data-sonraki]', g).onclick = function () { i++; ciz(); };
    var bz = $('[data-benzer]', g); if (bz) bz.onclick = function () {
      var ad2 = BANKA.filter(function (x) { return x.ders === q.ders && x.id !== q.id && sorular.indexOf(x) < 0; });
      var y = ad2.filter(function (x) { return x.konu === q.konu; })[0] || sec(ad2, 1)[0];
      if (y) { sorular.splice(i + 1, 0, y); bz.disabled = true; bz.textContent = 'Benzer soru sıraya eklendi'; } else bz.textContent = 'Benzer soru yok';
    };
    $('[data-sonraki]', g).focus({ preventScroll: true });
    kaydet();
  };
  var bitir = function () {
    var kayit = { t: Date.now(), ad: ad, mod: o.mod || 'test', sure: Math.round((Date.now() - t0) / 1000), c: cev };
    HM.gecmis.push(kayit); var dg = cev.filter(function (c) { var q = qBul(c.id); return q && q.d === c.s; }).length;
    K.hmgs.push({ t: Date.now(), d: dg, n: cev.length, k: {} }); kaydet(); if (G.basarimBak) G.basarimBak();
    sonucSahne(M, kayit, { kisa: true });
  };
  ciz();
};

/* ===================== SINAV SALONU ===================== */
/* cfg: { ad, tip: 'hmgs'|'hsy'|'test', bolum: [{ ad, sorular, sure (dk) }], goturur: 0|4, sonra: function(kayit) } */
var salon = function (M, cfg) {
  var b = 0, bolumler = cfg.bolum, kayit = { t: Date.now(), ad: cfg.ad, mod: cfg.tip === 'test' ? 'test' : 'sinav', tip: cfg.tip, sure: 0, c: [], bolum: [] }, tm = null;
  var calistir = function () {
    var B = bolumler[b], Q = B.sorular, n = Q.length, cev = {}, isr = {}, ms = {}, sira = Q.map(function (q) { return karistir(q.o.map(function (x, j) { return j; })); }), i = 0, bas = Date.now(), qBas = Date.now(), toplam = B.sure * 60, bitti = false;
    var kalan = function () { return Math.max(0, toplam - (Date.now() - bas) / 1000); };
    var dersBant = [], onceki = null; Q.forEach(function (q, k) { if (q.ders !== onceki) { dersBant.push({ d: q.ders, i: k }); onceki = q.ders; } });
    M.innerHTML = '<div class="hm-salon" tabindex="-1">' +
      '<header class="hm-sl-u"><div class="hm-sl-ad"><span class="k">' + X(cfg.ad) + (bolumler.length > 1 ? ' · oturum ' + (b + 1) + ' / ' + bolumler.length : '') + '</span><b>' + X(B.ad) + '</b></div>' +
      '<div class="hm-sl-sure"><svg viewBox="0 0 64 64" aria-hidden="true"><circle class="z" cx="32" cy="32" r="28"/><circle class="y" cx="32" cy="32" r="28"/></svg><b>' + sureYaz(toplam) + '</b><small>kalan</small></div>' +
      '<div class="hm-sl-ilr"><b><span data-cs>0</span> / ' + n + '</b><small>cevaplanan</small><div class="hm-ak-bar"><i data-cb></i></div></div>' +
      '<div class="hm-sl-btn"><button type="button" class="lx-btn ince" data-optik-ac aria-expanded="false">Optik form</button><button type="button" class="lx-btn pri" data-bitir>' + (b < bolumler.length - 1 ? 'Oturumu bitir' : 'Sınavı bitir') + '</button></div></header>' +
      '<div class="hm-sl-g"><section class="hm-ktp" aria-live="polite"></section>' +
      '<aside class="hm-optik" aria-label="Optik form"><div class="hm-op-b"><b>CEVAP KÂĞIDI</b><small>' + X(B.ad) + '</small></div><ol class="hm-op-l">' + Q.map(function (q, k) {
        var bant = dersBant.filter(function (x) { return x.i === k; })[0];
        return (bant ? '<li class="hm-op-d" style="--c:' + dersRenk(q.ders) + '">' + X(dersAd(q.ders)) + '</li>' : '') + '<li><button type="button" data-git="' + k + '" style="--c:' + dersRenk(q.ders) + '"><span>' + (k + 1) + '</span>' + harf.split('').map(function (h, j) { return '<i data-ob="' + j + '">' + h + '</i>'; }).join('') + '</button></li>';
      }).join('') + '</ol><p class="hm-op-lj"><i class="c"></i> cevaplı <i class="f"></i> işaretli <i></i> boş</p></aside></div>' +
      '<footer class="hm-sl-a"><button type="button" class="lx-btn" data-onc>← Önceki</button><button type="button" class="lx-btn" data-isr>⚑ İşaretle</button><button type="button" class="lx-btn" data-temizle>Cevabı sil</button><button type="button" class="lx-btn pri" data-snr>Sonraki →</button><small class="hm-kb">Klavye: A–E seç · ← → gez · F işaretle</small></footer></div>';
    var KT = $('.hm-ktp', M), OP = $('.hm-optik', M), SR = $('.hm-sl-sure', M), C = 2 * Math.PI * 28;
    $('.hm-sl-sure .y', M).style.strokeDasharray = C.toFixed(1);
    var zaman = function () { ms[i] = (ms[i] || 0) + (Date.now() - qBas); qBas = Date.now(); };
    var optikGuncelle = function (k) {
      var bt = $('[data-git="' + k + '"]', OP); if (!bt) return;
      bt.classList.toggle('c', cev[k] != null); bt.classList.toggle('f', !!isr[k]); bt.classList.toggle('on', k === i);
      $$('[data-ob]', bt).forEach(function (x) { x.classList.toggle('dol', cev[k] != null && sira[k][+x.getAttribute('data-ob')] === cev[k]); });
    };
    var sayGuncelle = function () { var c = Object.keys(cev).length; $('[data-cs]', M).textContent = c; $('[data-cb]', M).style.width = (c / n * 100) + '%'; };
    var goster = function (k, yon) {
      zaman(); var eski = i; i = Math.max(0, Math.min(n - 1, k)); optikGuncelle(eski); optikGuncelle(i);
      var q = Q[i];
      KT.innerHTML = '<article class="hm-kagit hm-sl-k ' + (yon < 0 ? 'gel-sol' : 'gel-sag') + '" style="--dr:' + dersRenk(q.ders) + '"><div class="hm-q-meta"><span class="hm-no">' + (i + 1) + '.</span><span class="hm-etk" style="--c:' + dersRenk(q.ders) + '">' + X(dersAd(q.ders)) + '</span>' + (isr[i] ? '<span class="hm-bayrak">⚑ işaretli</span>' : '') + '</div>' +
        '<h3 class="hm-kok">' + X(q.s) + '</h3><ol class="hm-sik hm-sik-s">' + sira[i].map(function (oi, j) { return '<li><button type="button" data-s="' + oi + '" aria-pressed="' + (cev[i] === oi) + '"><b>' + harf[j] + '</b><span>' + X(q.o[oi]) + '</span></button></li>'; }).join('') + '</ol></article>';
      $$('[data-s]', KT).forEach(function (bt) { bt.onclick = function () { isaretle(+bt.getAttribute('data-s')); }; });
      var ob = $('[data-git="' + i + '"]', OP); if (ob && ob.scrollIntoView && OP.offsetParent) { var r = ob.getBoundingClientRect(), pr = OP.getBoundingClientRect(); if (r.top < pr.top || r.bottom > pr.bottom) ob.scrollIntoView({ block: 'nearest' }); }
      $('[data-onc]', M).disabled = i === 0; $('[data-snr]', M).textContent = i === n - 1 ? 'Son soru' : 'Sonraki →';
      G.puanYaz((i + 1) + ' / ' + n);
    };
    var isaretle = function (oi) {
      cev[i] = oi; $$('[data-s]', KT).forEach(function (x) { x.setAttribute('aria-pressed', +x.getAttribute('data-s') === oi); });
      optikGuncelle(i); sayGuncelle();
      if (i < n - 1 && !RM()) setTimeout(function () { if (!bitti && cev[i] === oi) goster(i + 1, 1); }, 380);
    };
    var tik = function () {
      var k = kalan(), o = k / toplam; $('b', SR).textContent = sureYaz(k);
      $('.y', SR).style.strokeDashoffset = (C * (1 - o)).toFixed(1); SR.classList.toggle('az', k < 300); SR.classList.toggle('cok-az', k < 60);
      if (k <= 0) bitir(true);
    };
    var bitir = function (sureDoldu) {
      if (bitti) return; zaman();
      var bos = n - Object.keys(cev).length, isn = Object.keys(isr).filter(function (k) { return isr[k]; }).length;
      var son = function () {
        bitti = true; clearInterval(tm); tm = null; G.kapat(true);
        var c = Q.map(function (q, k) { return { id: q.id, s: cev[k] != null ? cev[k] : -1, ms: ms[k] || 0, f: isr[k] ? 1 : 0 }; });
        Q.forEach(function (q, k) { HM.gorulen[q.id] = Date.now(); if (cev[k] != null) kutuGuncelle(q.id, cev[k] === q.d); });
        seriEkle(Object.keys(cev).length);
        kayit.c = kayit.c.concat(c); kayit.bolum.push({ ad: B.ad, id: B.id || '', n: n, bas: kayit.c.length - n, sure: Math.round((Date.now() - bas) / 1000), limit: toplam });
        kayit.sure += Math.round((Date.now() - bas) / 1000);
        b++; if (b < bolumler.length) { aralik(); return; }
        kaydetSonuc();
      };
      if (sureDoldu) { G.toast && G.toast('Süre doldu. Cevapların kaydedildi.'); son(); return; }
      var m = G.modal('<span class="k">' + X(B.ad) + '</span><h2 id="lx-mt">' + (b < bolumler.length - 1 ? 'Oturumu bitir?' : 'Sınavı bitir?') + '</h2><div class="hm-bitir-oz"><p><b>' + (n - bos) + '</b> cevaplı</p><p><b>' + bos + '</b> boş</p><p><b>' + isn + '</b> işaretli</p><p><b>' + sureYaz(kalan()) + '</b> kalan süre</p></div>' +
        (bos ? '<p class="lx-not">' + (cfg.goturur ? 'Bu sınavda dört yanlış bir doğruyu götürür; emin olmadığın soruyu boş bırakmak mantıklı olabilir.' : 'HMGS\'de yanlış doğruyu götürmez; boş bırakmak yerine eleyerek tahmin et.') + '</p>' : '') +
        '<div class="lx-row"><button type="button" class="lx-btn" data-kapat>Sınava dön</button><button type="button" class="lx-btn pri" data-evet>Bitir ve sonucu gör</button></div>');
      $('[data-evet]', m).onclick = son;
    };
    var aralik = function () {
      var N = bolumler[b];
      M.innerHTML = '<div class="hm-ara"><span class="k">oturum arası</span><h2>' + X(N.ad) + '</h2><p>' + N.sorular.length + ' soru · ' + N.sure + ' dakika</p>' + (N.not ? '<p class="lx-not">' + X(N.not) + '</p>' : '') + '<button type="button" class="lx-btn pri" data-devam>Oturumu başlat</button></div>';
      $('[data-devam]', M).onclick = calistir;
    };
    var kaydetSonuc = function () {
      HM.gecmis.push(kayit);
      var dg = kayit.c.filter(function (c) { var q = qBul(c.id); return q && q.d === c.s; }).length;
      K.hmgs.push({ t: Date.now(), d: dg, n: kayit.c.length, k: {} }); kaydet(); if (G.basarimBak) G.basarimBak();
      if (cfg.sonra) cfg.sonra(kayit); else sonucSahne(M, kayit);
    };
    $$('[data-git]', OP).forEach(function (bt) { bt.onclick = function () { var k = +bt.getAttribute('data-git'); goster(k, k < i ? -1 : 1); if (D.body.clientWidth < 900) { OP.classList.remove('acik'); $('[data-optik-ac]', M).setAttribute('aria-expanded', 'false'); } }; });
    $('[data-onc]', M).onclick = function () { goster(i - 1, -1); };
    $('[data-snr]', M).onclick = function () { goster(i + 1, 1); };
    $('[data-isr]', M).onclick = function () { isr[i] = !isr[i]; optikGuncelle(i); goster(i, 0); };
    $('[data-temizle]', M).onclick = function () { delete cev[i]; optikGuncelle(i); sayGuncelle(); goster(i, 0); };
    $('[data-bitir]', M).onclick = function () { bitir(false); };
    $('[data-optik-ac]', M).onclick = function () { var a = OP.classList.toggle('acik'); this.setAttribute('aria-expanded', a); };
    var SL = $('.hm-salon', M);
    SL.addEventListener('keydown', function (e) {
      if (e.target.closest('textarea,input,select') || D.querySelector('.lx-modal')) return;
      var k = e.key.toLocaleUpperCase('tr'), j = harf.indexOf(k); if (j < 0 && /^[1-5]$/.test(e.key)) j = +e.key - 1;
      if (j >= 0 && j < Q[i].o.length) { e.preventDefault(); isaretle(sira[i][j]); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); goster(i + 1, 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); goster(i - 1, -1); }
      else if (k === 'F') { e.preventDefault(); isr[i] = !isr[i]; optikGuncelle(i); goster(i, 0); }
    });
    Q.forEach(function (q, k) { optikGuncelle(k); });
    goster(0, 1); tik(); clearInterval(tm); tm = setInterval(tik, 1000);
    G.simDur = function () { clearInterval(tm); tm = null; };
    SL.focus({ preventScroll: true });
  };
  calistir();
};

/* ===================== SONUÇ SAHNESİ ===================== */
/* bir kaydın ders bazında dökümü */
var dokum = function (c) {
  var d = {}, top = { d: 0, y: 0, b: 0, ms: 0 };
  c.forEach(function (x) { var q = qBul(x.id); if (!q) return; var k = d[q.ders] = d[q.ders] || { d: 0, y: 0, b: 0, ms: 0, n: 0 }; k.n++; k.ms += x.ms || 0; top.ms += x.ms || 0;
    if (x.s == null || x.s < 0) { k.b++; top.b++; } else if (x.s === q.d) { k.d++; top.d++; } else { k.y++; top.y++; } });
  return { d: d, top: top };
};
var oncekiKayit = function (kayit) { for (var i = HM.gecmis.length - 1; i >= 0; i--) { var g = HM.gecmis[i]; if (g !== kayit && g.mod === kayit.mod && g.tip === kayit.tip && g.c && g.c.length === kayit.c.length) return g; } return null; };
var sonucSahne = function (M, kayit, o) {
  o = o || {}; var dk = dokum(kayit.c), n = kayit.c.length, T = dk.top, puan = oran(T.d, n), hsy = kayit.tip === 'hsy';
  var onc = oncekiKayit(kayit), dkO = onc ? dokum(onc.c) : null;
  var dersler = DERSLER.filter(function (x) { return dk.d[x.id]; });
  var ort = n ? T.ms / n / 1000 : 0, ideal = A.sure * 60 / A.soru;
  var gec = puan >= A.baraj;
  G.puanYaz(T.d + ' / ' + n);
  var bar = dersler.map(function (x, i) {
    var k = dk.d[x.id], p = oran(k.d, k.n), net = hsy ? (k.d - k.y / 4) : k.d;
    return '<li style="--i:' + i + ';--w:' + p + '%;--c:' + dersRenk(x.id) + '"><span>' + X(x.ad) + '</span><i class="' + sinif(p) + '"></i><b>' + (hsy ? net.toFixed(2).replace(/\.?0+$/, '') + ' net' : k.d + '/' + k.n) + '</b><small>' + k.y + ' Y · ' + k.b + ' B</small></li>';
  }).join('');
  /* hız şeridi */
  var maxMs = Math.max.apply(null, kayit.c.map(function (c) { return c.ms || 0; }).concat([ideal * 2000]));
  var serit = kayit.c.map(function (c, i) { var q = qBul(c.id), dur = !q || c.s == null || c.s < 0 ? 'b' : c.s === q.d ? 'd' : 'y'; return '<i class="' + dur + '" style="--h:' + Math.max(6, Math.round((c.ms || 0) / maxMs * 100)) + '%;--i:' + i + '" title="' + (i + 1) + '. soru · ' + Math.round((c.ms || 0) / 1000) + ' sn"></i>'; }).join('');
  var yanlislar = kayit.c.map(function (c, i) { return { c: c, i: i, q: qBul(c.id) }; }).filter(function (x) { return x.q && x.c.s !== x.q.d; });
  var eks = dersler.map(function (x) { var k = dk.d[x.id], k2 = dkO && dkO.d[x.id]; return { ad: x.ad, kisa: KISA[x.id], v: oran(k.d, k.n), v2: k2 ? oran(k2.d, k2.n) : null }; });
  M.innerHTML = '<div class="hm-sonuc">' +
    '<section class="hm-sn-ust"><div class="hm-sn-g">' + gosterge(puan, A.baraj, hsy ? 'doğru oranı' : (n === A.soru ? 'HMGS puanı' : 'başarı yüzdesi')) +
    (gec && !o.kisa ? '<div class="hm-muhur"><b>BARAJ</b><span>GEÇİLDİ</span></div>' : '') + '</div>' +
    '<div class="hm-sn-b"><span class="k">' + X(kayit.ad) + ' · ' + new Date(kayit.t).toLocaleDateString('tr-TR') + '</span><h2>' + (o.kisa ? 'Çalışma tamamlandı' : gec ? 'Tebrikler, barajın üstündesin' : 'Barajın ' + (A.baraj - puan) + ' puan altındasın') + '</h2>' +
    '<div class="hm-sn-chip"><p class="d"><b data-say="' + T.d + '">' + T.d + '</b>doğru</p><p class="y"><b data-say="' + T.y + '">' + T.y + '</b>yanlış</p><p class="b"><b data-say="' + T.b + '">' + T.b + '</b>boş</p><p><b>' + sureYaz(kayit.sure) + '</b>süre</p><p class="' + (ort > ideal ? 'y' : 'd') + '"><b>' + Math.round(ort) + ' sn</b>ort. / soru</p></div>' +
    (onc ? '<p class="hm-fark">Önceki aynı türdeki denemene göre: <b class="' + (T.d - dokum(onc.c).top.d >= 0 ? 'art' : 'az') + '">' + (T.d - dokum(onc.c).top.d >= 0 ? '+' : '') + (T.d - dokum(onc.c).top.d) + ' doğru</b></p>' : '') +
    (n === A.soru ? '<p class="lx-not">HMGS puanı: doğru sayısı / 120 × 100; yanlışlar doğruları götürmez. Bazı kaynaklar 2026 sonrası standart puana geçiş ihtimalini yazıyor; resmî kılavuzu kontrol et.</p>' : '') + '</div></section>' +
    '<section class="hm-sn-iki">' + (eks.length >= 3 ? '<div class="hm-kart"><h3>Ders radarı</h3>' + radar(eks) + (dkO ? '<p class="hm-lj"><i class="p"></i> bu deneme <i class="p2"></i> önceki</p>' : '') + '</div>' : '') +
    '<div class="hm-kart"><h3>' + (hsy ? 'Ders bazında net' : 'Ders bazında doğru') + '</h3><ul class="hm-bar">' + bar + '</ul></div></section>' +
    '<section class="hm-kart"><h3>Hız şeridi</h3><p class="hm-alt">Her çubuk bir soru; yükseklik harcadığın süre. Yeşil doğru, kırmızı yanlış, gri boş. Önerilen tempo: soru başına ~' + Math.round(ideal) + ' sn.</p><div class="hm-serit" style="--ideal:' + Math.round(ideal * 1000 / maxMs * 100) + '%">' + serit + '<span class="hm-serit-i">ideal tempo</span></div></section>' +
    (yanlislar.length ? '<section class="hm-kart"><h3>Yanlışlarını etiketle <small>(' + yanlislar.length + ')</small></h3><p class="hm-alt">Neden yanlış yaptığını işaretle; analiz ekranı çalışma önerilerini buna göre verir. Soruya tıklayınca animasyonlu çözüm açılır.</p><ol class="hm-yl">' +
      yanlislar.slice(0, 40).map(function (x) { var ned = HM.neden[x.q.id]; return '<li data-yl="' + x.i + '"><button type="button" class="hm-yl-s" data-coz="' + x.i + '"><span>' + (x.i + 1) + '.</span><b>' + X(x.q.s.length > 140 ? x.q.s.slice(0, 138) + '…' : x.q.s) + '</b><small style="--c:' + dersRenk(x.q.ders) + '">' + X(dersAd(x.q.ders)) + (x.c.s < 0 ? ' · boş' : '') + '</small></button><div class="hm-ned">' + NEDEN.map(function (nn) { return '<button type="button" data-ned="' + nn[0] + '" data-q="' + x.q.id + '" style="--c:' + nn[2] + '" aria-pressed="' + (ned === nn[0]) + '">' + nn[1] + '</button>'; }).join('') + '</div><div class="hm-yl-c" hidden></div></li>'; }).join('') + '</ol></section>' : '') +
    '<div class="lx-row hm-sn-alt">' + (o.tekrar ? '<button type="button" class="lx-btn" data-tekrar>Yeniden çöz</button>' : '') + '<button type="button" class="lx-btn" data-hs="analiz">Analiz</button><button type="button" class="lx-btn" data-hs="defter">Yanlış defteri</button><button type="button" class="lx-btn pri" data-hs="pano">Panoya dön</button></div></div>';
  $$('[data-hs]', M).forEach(function (b) { b.onclick = function () { G.hmgs(b.getAttribute('data-hs')); }; });
  $$('[data-ned]', M).forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-q'), v = b.getAttribute('data-ned'); HM.neden[id] = v; $$('[data-q="' + id + '"]', M).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); kaydet(); }; });
  $$('[data-coz]', M).forEach(function (b) { b.onclick = function () { var i = +b.getAttribute('data-coz'), li = b.closest('li'), cz = $('.hm-yl-c', li); if (!cz.hidden) { cz.hidden = true; return; } var x = kayit.c[i]; cz.innerHTML = cozumHTML(qBul(x.id), x.s); cz.hidden = false; }; });
  sayacBaslat(M);
  if (gec && !o.kisa) konfeti(M);
  if (M.scrollIntoView) M.scrollTop = 0;
};

/* ===================== ANA PENCERE VE SEKMELER ===================== */
var SEKME = [['pano', 'Pano', '◎'], ['ogren', 'Öğrenerek çöz', '✎'], ['test', 'Test kur', '☰'], ['sinav', 'Sınav salonu', '⏱'], ['hsy', 'Hâkim-savcı', '⚖'], ['analiz', 'Analiz', '↗'], ['plan', 'Plan', '▦'], ['defter', 'Yanlış defteri', '↻'], ['kaynak', 'Kaynak', 'ℹ']];
G.hmgs = function (sekme, arg) {
  var g = G.simAc('HMGS Merkezi', 'Hukuk Mesleklerine Giriş Sınavı · ' + A.soru + ' soru · ' + A.sure + ' dk · baraj ' + A.baraj + ' · hâkim-savcı modu', '#3E3A7A');
  sekme = sekme === 'genel' ? 'pano' : (sekme || 'pano');
  if (!SEKME.some(function (s) { return s[0] === sekme; })) sekme = 'pano';
  g.innerHTML = '<div class="hm"><nav class="hm-nav" role="tablist" aria-label="HMGS Merkezi">' + SEKME.map(function (s) { var bek = s[0] === 'defter' && HAZIR ? tekrarBekleyen().length : 0; return '<button type="button" role="tab" data-hs="' + s[0] + '" aria-selected="' + (s[0] === sekme) + '"><i aria-hidden="true">' + s[2] + '</i><span>' + s[1] + '</span>' + (bek ? '<em>' + bek + '</em>' : '') + '</button>'; }).join('') + '</nav><div class="hm-g" id="hm-g"></div></div>';
  $$('[data-hs]', g).forEach(function (b) { b.onclick = function () { G.hmgs(b.getAttribute('data-hs')); }; });
  var M = $('#hm-g', g); G.puanYaz('');
  yukleniyor(M);
  bankaHazirla(function () {
    if (!M.isConnected) return;
    ({ pano: pano, ogren: ogren, test: testKur, sinav: sinavSec, hsy: hsy, analiz: analiz, plan: plan, defter: defter, kaynak: kaynak })[sekme](M, arg);
    var bek = tekrarBekleyen().length, db = $('[data-hs="defter"]', g); if (db && bek && !$('em', db)) db.insertAdjacentHTML('beforeend', '<em>' + bek + '</em>');
  });
};
/* çalışma masası (lexlab-masa.js) için ders istatistiği; soru bankası gerekirse yüklenir */
G.hmgsOzet = function (cb) { bankaHazirla(function () { cb({ st: dersIstat(), tahmin: tahmin() }); }); };
var git = function (M) { $$('[data-git-s]', M).forEach(function (b) { b.onclick = function () { G.hmgs(b.getAttribute('data-git-s'), b.getAttribute('data-arg') || undefined); }; }); };

/* ---------------- sınav başlatıcılar ---------------- */
var hmgsBaslat = function (M, olcek, ad) {
  var sorular = olcek === 1 ? dagilimSec(hmgsDag(), 1) : dagilimN(Math.round(A.soru * olcek)), dk = Math.round(A.sure * sorular.length / A.soru);
  salon(M, { ad: ad, tip: olcek === 1 ? 'hmgs' : 'test', bolum: [{ ad: 'Hukuk Mesleklerine Giriş Sınavı', sorular: sorular, sure: dk }], goturur: 0 });
};

/* ---------------- PANO ---------------- */
var pano = function (M) {
  var st = dersIstat(), th = tahmin(st), kg = kalanGun(), sr = seriGun(), bg = bugun(), hedef = HM.ayar.gunluk || 40, bek = tekrarBekleyen().length;
  var denemeler = HM.gecmis.filter(function (x) { return x.mod === 'sinav' && x.c && x.c.length >= 20; }).slice(-10);
  var spark = denemeler.length > 1 ? cizgi(denemeler.map(function (x) { var t = dokum(x.c).top; return oran(t.d, x.c.length); }), 220, 60, true) : '';
  var maxW = 15;
  var harita = DERSLER.map(function (d, i) {
    var k = st[d.id], p = k ? oran(k.d, k.n) : null, cls = d.w >= 12 ? 'b4' : d.w >= 9 ? 'b3' : d.w >= 6 ? 'b2' : 'b1', havuz = dersHavuz(d.id).length;
    return '<button type="button" class="hm-hc ' + cls + (p == null ? ' yok' : ' ' + sinif(p)) + '" data-ders="' + d.id + '" style="--c:' + dersRenk(d.id) + ';--p:' + (p || 0) + '%;--i:' + i + '"><span class="hm-hc-w">' + d.w + ' soru</span><b>' + X(d.ad) + '</b><span class="hm-hc-p">' + (p == null ? 'henüz yok' : '%' + p) + '</span><small>' + (k ? k.n + ' çözüldü · ' : '') + havuz + ' soru bankada</small><i class="hm-hc-dol"></i></button>';
  }).join('');
  M.innerHTML = '<div class="hm-pano">' +
    '<section class="hm-hero">' +
      '<div class="hm-h-k hm-geri"><span class="k">sınava kalan</span>' + (kg != null && kg >= 0 ? '<b class="hm-dev"><span data-say="' + kg + '">' + kg + '</span><small>gün</small></b><p>' + sinavTarih().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) + '</p>' : '<b class="hm-dev">—</b><p>Sınav tarihini gir; plan buna göre kurulur.</p>') + '<label class="hm-tarih">Sınav tarihi <input type="date" value="' + X(HM.ayar.tarih || '') + '" data-tarih></label><small class="hm-alt">2027 takvimi ÖSYM\'den açıklanınca gir.</small></div>' +
      '<div class="hm-h-k hm-h-g">' + gosterge(th.puan, A.baraj, 'tahmini HMGS puanı') + '<p class="hm-alt">Tahmin güveni %' + th.guven + ' · çözdükçe netleşir</p></div>' +
      '<div class="hm-h-k hm-h-s"><span class="k">bugün</span>' + halka(bg / hedef, bg + '<small>/' + hedef + '</small>', 'hm-hlk-b') + '<p><b class="hm-alev' + (sr ? ' on' : '') + '">' + sr + ' gün</b> çalışma serisi</p>' + (spark ? '<div class="hm-spark"><span class="k">son denemeler</span>' + spark + '</div>' : '') + '</div>' +
    '</section>' +
    '<section class="hm-hizli">' +
      '<button type="button" class="hm-hz ana" data-bas="tam"><i>⏱</i><b>Tam deneme</b><span>120 soru · 155 dk · ÖSYM dağılımı</span></button>' +
      '<button type="button" class="hm-hz" data-bas="yari"><i>½</i><b>Yarım deneme</b><span>60 soru · 78 dk</span></button>' +
      '<button type="button" class="hm-hz" data-bas="mini"><i>⚡</i><b>Hızlı 20</b><span>20 soru · 26 dk</span></button>' +
      '<button type="button" class="hm-hz" data-git-s="hsy"><i>⚖</i><b>Hâkim-savcı</b><span>yazılı · mülakat · klasik</span></button>' +
      '<button type="button" class="hm-hz' + (bek ? ' uyar' : '') + '" data-git-s="defter"><i>↻</i><b>Tekrar zamanı</b><span>' + (bek ? bek + ' soru bekliyor' : 'bekleyen yok') + '</span></button>' +
    '</section>' +
    '<section class="hm-kart"><div class="hm-bas"><h3>Ders hakimiyet haritası</h3><p class="hm-alt">Kutu büyüklüğü sınavdaki ağırlık, doluluk ve renk senin başarın. Bir derse tıkla: konu kırılımı ve çalışma seçenekleri.</p></div><div class="hm-harita">' + harita + '</div>' +
      '<p class="hm-lj"><i class="iyi"></i> %70+ <i class="orta"></i> %50–69 <i class="zay"></i> %50 altı <i class="yok"></i> veri yok</p></section>' +
    '<section class="hm-kart"><div class="hm-bas"><h3>Bugünün planı</h3><button type="button" class="lx-btn ince" data-git-s="plan">Planın tamamı →</button></div>' + gunPlanHTML(planKur()[0]) + '</section>' +
  '</div>';
  git(M);
  $('[data-tarih]', M).onchange = function () { HM.ayar.tarih = this.value; kaydet(); pano(M); };
  $$('[data-bas]', M).forEach(function (b) { b.onclick = function () { var t = b.getAttribute('data-bas'); hmgsBaslat(M, t === 'tam' ? 1 : t === 'yari' ? .5 : 1 / 6, t === 'tam' ? 'Tam HMGS denemesi' : t === 'yari' ? 'Yarım HMGS denemesi' : 'Hızlı 20'); }; });
  $$('[data-ders]', M).forEach(function (b) { b.onclick = function () { dersDetay(M, b.getAttribute('data-ders')); }; });
  planBagla(M);
  sayacBaslat(M);
};
/* çizgi grafik: değerler 0-100 */
var cizgi = function (v, w, h, kucuk) {
  var n = v.length, px = function (i) { return n < 2 ? w / 2 : 8 + i * (w - 16) / (n - 1); }, py = function (x) { return h - 6 - x / 100 * (h - 12); };
  var d = v.map(function (x, i) { return (i ? 'L' : 'M') + px(i).toFixed(1) + ' ' + py(x).toFixed(1); }).join(' ');
  return '<svg class="hm-cizgi-g' + (kucuk ? ' k' : '') + '" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Deneme puanları: ' + v.join(', ') + '"><line class="b" x1="0" x2="' + w + '" y1="' + py(A.baraj).toFixed(1) + '" y2="' + py(A.baraj).toFixed(1) + '"/><path class="l" d="' + d + '" pathLength="1"/>' + v.map(function (x, i) { return '<circle class="' + sinif(x) + '" cx="' + px(i).toFixed(1) + '" cy="' + py(x).toFixed(1) + '" r="' + (kucuk ? 3 : 4.5) + '"><title>' + x + '</title></circle>'; }).join('') + '</svg>';
};
var dersDetay = function (M, id) {
  var st = dersIstat()[id], havuz = dersHavuz(id), konular = {};
  havuz.forEach(function (q) { var k = konular[q.konu] = konular[q.konu] || { n: 0, d: 0, c: 0 }; k.n++; });
  if (st) Object.keys(st.konu).forEach(function (k) { if (konular[k]) { konular[k].d = st.konu[k][0]; konular[k].c = st.konu[k][1]; } });
  var ks = Object.keys(konular).sort(function (a, b) { var x = konular[a], y = konular[b]; return (x.c ? x.d / x.c : 2) - (y.c ? y.d / y.c : 2); });
  var m = G.modal('<div class="hm-dd" style="--c:' + dersRenk(id) + '"><span class="k">HMGS · ' + (DA[id] ? DA[id].w : 0) + ' soru (%' + ((DA[id] ? DA[id].w : 0) / 1.2).toFixed(1).replace('.0', '') + ')</span><h2 id="lx-mt">' + X(dersAd(id)) + '</h2>' +
    '<div class="hm-dd-oz">' + halka(st ? st.d / st.n : 0, st ? '%' + oran(st.d, st.n) : '—') + '<p><b>' + (st ? st.n : 0) + '</b> çözülen<br><b>' + havuz.length + '</b> bankadaki soru<br><b>' + (st && st.n ? Math.round(st.ms / st.n / 1000) : 0) + ' sn</b> ort. süre</p></div>' +
    '<h3>Konu kırılımı <small>zayıftan güçlüye</small></h3><ul class="hm-dd-k">' + ks.slice(0, 40).map(function (k, i) { var x = konular[k], p = x.c ? oran(x.d, x.c) : null; return '<li style="--i:' + i + ';--w:' + (p || 0) + '%"><span>' + X(k) + '</span><i class="' + (p == null ? 'yok' : sinif(p)) + '"></i><b>' + (p == null ? '—' : '%' + p) + '</b><small>' + x.n + ' soru</small><button type="button" class="lx-btn ince" data-kt="' + X(k) + '">Çöz</button></li>'; }).join('') + '</ul>' +
    '<div class="lx-row"><button type="button" class="lx-btn" data-dd="ogren">Öğrenerek çöz (5)</button><button type="button" class="lx-btn" data-dd="zayif">Zayıf konulardan 10</button><button type="button" class="lx-btn pri" data-dd="test">20 soruluk test</button></div></div>', 'hm-mk');
  $$('[data-kt]', m).forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-kt'); G.kapat(true); akis(M, sec(havuz.filter(function (q) { return q.konu === k; }), 6), dersAd(id) + ' · ' + k, { ogren: true, mod: 'ogren' }); }; });
  $$('[data-dd]', m).forEach(function (b) { b.onclick = function () {
    var t = b.getAttribute('data-dd'); G.kapat(true);
    if (t === 'ogren') akis(M, sec(havuz, 5), 'Öğrenerek çöz · ' + dersAd(id), { ogren: true, mod: 'ogren' });
    else if (t === 'zayif') { var zk = ks.slice(0, 4); akis(M, sec(havuz.filter(function (q) { return zk.indexOf(q.konu) >= 0; }), 10), dersAd(id) + ' · zayıf konular', { ogren: true, mod: 'ogren' }); }
    else salon(M, { ad: dersAd(id) + ' testi', tip: 'test', bolum: [{ ad: dersAd(id), sorular: sec(havuz, 20), sure: 26 }] });
  }; });
};

/* ---------------- ÖĞRENEREK ÇÖZ ---------------- */
var ogren = function (M, arg) {
  if (arg && DERSLER.some(function (d) { return d.id === arg; })) { konuSec(M, arg); return; }
  var st = dersIstat();
  M.innerHTML = '<div class="hm-ogren"><div class="hm-bas"><h3>Öğrenerek çöz</h3><p class="hm-alt">Her sorudan sonra çeldiriciler tek tek elenir, dayanak madde ve kural adım adım açılır; ders paketlerinden gelen sorularda konu ipucu ve tuzağı da gösterilir.</p></div>' +
    '<div class="hm-dersler">' + DERSLER.map(function (d, i) { var k = st[d.id], p = k ? oran(k.d, k.n) : null; return '<button type="button" data-od="' + d.id + '" style="--c:' + dersRenk(d.id) + ';--i:' + i + '"><b>' + X(d.ad) + '</b><small>' + dersHavuz(d.id).length + ' soru · ' + d.w + ' HMGS</small>' + (p != null ? '<em class="' + sinif(p) + '">%' + p + '</em>' : '') + '</button>'; }).join('') + '</div></div>';
  $$('[data-od]', M).forEach(function (b) { b.onclick = function () { konuSec(M, b.getAttribute('data-od')); }; });
};
var konuSec = function (M, id) {
  var havuz = dersHavuz(id), k = {}; havuz.forEach(function (q) { k[q.konu] = (k[q.konu] || 0) + 1; });
  var st = dersIstat()[id];
  M.innerHTML = '<div class="hm-ogren" style="--c:' + dersRenk(id) + '"><div class="hm-bas"><button type="button" class="lx-btn ince" data-geri>← Dersler</button><h3>' + X(dersAd(id)) + '</h3></div>' +
    '<div class="lx-row"><button type="button" class="lx-btn pri" data-hep="5">Karışık 5 soru</button><button type="button" class="lx-btn" data-hep="10">Karışık 10 soru</button></div>' +
    '<ul class="hm-konular">' + Object.keys(k).map(function (ad, i) { var s = st && st.konu[ad], p = s ? oran(s[0], s[1]) : null; return '<li style="--i:' + i + '"><button type="button" data-ok="' + X(ad) + '"><b>' + X(ad) + '</b><small>' + k[ad] + ' soru</small>' + (p != null ? '<em class="' + sinif(p) + '">%' + p + '</em>' : '') + '</button></li>'; }).join('') + '</ul></div>';
  $('[data-geri]', M).onclick = function () { ogren(M); };
  $$('[data-hep]', M).forEach(function (b) { b.onclick = function () { akis(M, sec(havuz, +b.getAttribute('data-hep')), 'Öğrenerek çöz · ' + dersAd(id), { ogren: true, mod: 'ogren' }); }; });
  $$('[data-ok]', M).forEach(function (b) { b.onclick = function () { var ad = b.getAttribute('data-ok'); akis(M, sec(havuz.filter(function (q) { return q.konu === ad; }), 8), dersAd(id) + ' · ' + ad, { ogren: true, mod: 'ogren' }); }; });
};

/* ---------------- TEST KUR ---------------- */
var testKur = function (M) {
  M.innerHTML = '<form class="hm-tk"><div class="hm-bas"><h3>Test kur</h3><p class="hm-alt">Dersleri seç; anında geri bildirim açıksa her sorudan sonra çözüm gelir, kapalıysa sınav salonunda süreli çözersin.</p></div>' +
    '<fieldset><legend>Dersler <button type="button" class="lx-btn ince" data-tum>Tümü</button></legend><div class="hm-cip">' + DERSLER.map(function (d) { return '<label style="--c:' + dersRenk(d.id) + '"><input type="checkbox" name="d" value="' + d.id + '"><span>' + X(d.ad) + '</span></label>'; }).join('') + '</div></fieldset>' +
    '<fieldset><legend>Zorluk</legend><div class="hm-seg">' + [['0', 'Hepsi'], ['1', 'Kolay'], ['2', 'Orta'], ['3', 'Zor']].map(function (x, i) { return '<label><input type="radio" name="z" value="' + x[0] + '"' + (i ? '' : ' checked') + '><span>' + x[1] + '</span></label>'; }).join('') + '</div></fieldset>' +
    '<fieldset><legend>Kaynak</legend><div class="hm-seg">' + [['hepsi', 'Bütün sorular'], ['yeni', 'Hiç görmediklerim'], ['yanlis', 'Yanlış yaptıklarım'], ['isaret', 'İşaretlediklerim'], ['olumsuz', 'Olumsuz kökler']].map(function (x, i) { return '<label><input type="radio" name="k" value="' + x[0] + '"' + (i ? '' : ' checked') + '><span>' + x[1] + '</span></label>'; }).join('') + '</div></fieldset>' +
    '<fieldset><legend>Soru sayısı</legend><div class="hm-seg">' + [10, 20, 30, 40].map(function (x) { return '<label><input type="radio" name="n" value="' + x + '"' + (x === 20 ? ' checked' : '') + '><span>' + x + '</span></label>'; }).join('') + '</div></fieldset>' +
    '<label class="hm-tg"><input type="checkbox" name="an" checked><span></span>Anında geri bildirim (öğrenme modu)</label>' +
    '<p class="hm-tk-s" aria-live="polite"></p><button class="lx-btn pri">Testi başlat</button></form>';
  var f = $('.hm-tk', M);
  var havuzBul = function () {
    var ds = $$('input[name="d"]:checked', f).map(function (x) { return x.value; }), z = +f.querySelector('[name="z"]:checked').value, kk = f.querySelector('[name="k"]:checked').value;
    var yanlis = {}; tumCevaplar().forEach(function (x) { if (x.c.s !== x.q.d) yanlis[x.q.id] = 1; });
    var isr = {}; HM.gecmis.forEach(function (g) { (g.c || []).forEach(function (c) { if (c.f) isr[c.id] = 1; }); });
    return BANKA.filter(function (q) { return (!ds.length || ds.indexOf(q.ders) >= 0) && (!z || q.z === z) && (kk === 'hepsi' || (kk === 'yeni' && !HM.gorulen[q.id]) || (kk === 'yanlis' && yanlis[q.id]) || (kk === 'isaret' && isr[q.id]) || (kk === 'olumsuz' && olumsuz(q.s))); });
  };
  var say = function () { $('.hm-tk-s', f).textContent = havuzBul().length + ' uygun soru'; };
  f.addEventListener('change', say); say();
  $('[data-tum]', f).onclick = function () { var c = $$('input[name="d"]', f), hep = c.every(function (x) { return x.checked; }); c.forEach(function (x) { x.checked = !hep; }); say(); };
  f.onsubmit = function (e) {
    e.preventDefault(); var h = havuzBul(), n = +f.querySelector('[name="n"]:checked').value; if (!h.length) { G.toast && G.toast('Bu seçimle soru yok.'); return; }
    var s = sec(h, n);
    if (f.an.checked) akis(M, s, 'Özel test', { ogren: true, mod: 'test' });
    else salon(M, { ad: 'Özel test', tip: 'test', bolum: [{ ad: s.length + ' soruluk test', sorular: s, sure: Math.max(5, Math.round(s.length * A.sure / A.soru)) }] });
  };
};

/* ---------------- SINAV SALONU SEÇİMİ ---------------- */
var sinavSec = function (M) {
  var denemeler = HM.gecmis.filter(function (x) { return x.mod === 'sinav'; }).slice(-8).reverse();
  M.innerHTML = '<div class="hm-ss"><div class="hm-salon-giris"><svg viewBox="0 0 320 120" aria-hidden="true" class="hm-sg-svg"><rect x="0" y="96" width="320" height="24" class="z"/>' + [0, 1, 2, 3, 4, 5].map(function (i) { return '<g class="hm-sg-m" style="--i:' + i + '"><rect x="' + (14 + i * 50) + '" y="62" width="40" height="8" rx="2"/><rect x="' + (30 + i * 50) + '" y="70" width="6" height="26"/><rect x="' + (20 + i * 50) + '" y="52" width="26" height="10" rx="2" class="k"/></g>'; }).join('') + '<rect x="120" y="8" width="80" height="34" rx="4" class="t"/><text x="160" y="30" class="tt">ÖSYM</text></svg>' +
    '<div><span class="k">sınav salonu</span><h3>Gerçek koşullarda dene</h3><p>Kitapçık görünümü, optik form, süre halkası, işaretleyip dönme ve klavye kısayolları. Sorular resmî ders dağılımına göre seçilir, şıklar karıştırılır.</p></div></div>' +
    '<div class="hm-ss-l">' +
      '<button type="button" class="hm-ss-k ana" data-bas="1"><b>Tam HMGS</b><span>120 soru · 155 dakika</span><small>20 ders · resmî dağılım</small></button>' +
      '<button type="button" class="hm-ss-k" data-bas=".5"><b>Yarım deneme</b><span>60 soru · 78 dakika</span><small>dağılım yarıya ölçeklenir</small></button>' +
      '<button type="button" class="hm-ss-k" data-bas=".25"><b>Çeyrek deneme</b><span>30 soru · 39 dakika</span><small>ağırlıklara göre dağıtılır</small></button>' +
      '<button type="button" class="hm-ss-k" data-git-s="hsy"><b>Hâkim-savcı yazılısı</b><span>35 + 35 soru · 4 yanlış 1 doğru</span><small>ortak alan + adli yargı</small></button>' +
    '</div>' +
    (denemeler.length ? '<section class="hm-kart"><h3>Geçmiş denemeler</h3><ol class="hm-gecmis">' + denemeler.map(function (g) { var t = dokum(g.c).top, p = oran(t.d, g.c.length); return '<li><span class="' + sinif(p) + '">' + p + '</span><b>' + X(g.ad) + '</b><small>' + new Date(g.t).toLocaleDateString('tr-TR') + ' · ' + t.d + ' D · ' + t.y + ' Y · ' + t.b + ' B · ' + sureYaz(g.sure) + '</small><button type="button" class="lx-btn ince" data-gor="' + HM.gecmis.indexOf(g) + '">Sonuç</button></li>'; }).join('') + '</ol></section>' : '') + '</div>';
  git(M);
  $$('[data-bas]', M).forEach(function (b) { b.onclick = function () { var o = +b.getAttribute('data-bas'); hmgsBaslat(M, o, o === 1 ? 'Tam HMGS denemesi' : o === .5 ? 'Yarım HMGS denemesi' : 'Çeyrek HMGS denemesi'); }; });
  $$('[data-gor]', M).forEach(function (b) { b.onclick = function () { sonucSahne(M, HM.gecmis[+b.getAttribute('data-gor')]); }; });
};

/* ---------------- ANALİZ ---------------- */
var analiz = function (M) {
  var hep = tumCevaplar().filter(function (x) { return x.c.s != null; }), st = dersIstat(), th = tahmin(st);
  if (hep.length < 5) { M.innerHTML = '<div class="hm-bos"><h3>Analiz için biraz soru çöz</h3><p>En az birkaç soru çözdükten sonra hız, strateji ve ders analizi burada görünür.</p><button type="button" class="lx-btn pri" data-git-s="sinav">Sınav salonuna git</button></div>'; git(M); return; }
  var ideal = A.sure * 60 / A.soru;
  /* hız dilimleri */
  var dil = [[0, 30, '<30 sn'], [30, 60, '30–60'], [60, 90, '60–90'], [90, 120, '90–120'], [120, 1e9, '120+']].map(function (r) { var s = hep.filter(function (x) { var sn = (x.c.ms || 0) / 1000; return x.c.s >= 0 && sn >= r[0] && sn < r[1]; }); return { ad: r[2], n: s.length, d: s.filter(function (x) { return x.c.s === x.q.d; }).length }; });
  var dmax = Math.max.apply(null, dil.map(function (x) { return x.n; }).concat([1]));
  /* nedenler */
  var ned = {}, nt = 0; Object.keys(HM.neden).forEach(function (id) { if (!qBul(id)) return; var v = HM.neden[id]; ned[v] = (ned[v] || 0) + 1; nt++; });
  var donut = (function () { if (!nt) return '<p class="hm-alt">Henüz etiket yok. Sonuç ekranında yanlışlarını etiketle.</p>'; var a0 = 0, r = 52, c = 2 * Math.PI * r, s = '<svg viewBox="0 0 140 140" class="hm-donut" aria-hidden="true">'; Object.keys(ned).forEach(function (k, i) { var p = ned[k] / nt, n = NEDEN_AD[k] || [k, k, '#999']; s += '<circle cx="70" cy="70" r="' + r + '" style="stroke:' + n[2] + ';stroke-dasharray:' + (c * p).toFixed(1) + ' ' + c.toFixed(1) + ';stroke-dashoffset:' + (-c * a0).toFixed(1) + ';--i:' + i + '"/>'; a0 += p; }); return s + '<text x="70" y="76">' + nt + '</text></svg><ul class="hm-ned-l">' + Object.keys(ned).sort(function (a, b) { return ned[b] - ned[a]; }).map(function (k) { var n = NEDEN_AD[k] || [k, k, '#999']; return '<li style="--c:' + n[2] + '"><i></i>' + X(n[1]) + ' <b>%' + oran(ned[k], nt) + '</b></li>'; }).join('') + '</ul>'; })();
  /* olumsuz kök ve zorluk */
  var grup = function (f) { var s = hep.filter(function (x) { return x.c.s >= 0 && f(x.q); }); return { n: s.length, p: oran(s.filter(function (x) { return x.c.s === x.q.d; }).length, s.length) }; };
  var olm = grup(function (q) { return olumsuz(q.s); }), olp = grup(function (q) { return !olumsuz(q.s); });
  var zr = [1, 2, 3].map(function (z) { return grup(function (q) { return (q.z || 1) === z; }); });
  var bos = hep.filter(function (x) { return x.c.s < 0; }).length;
  /* fırsat: ağırlık × eksik */
  var firsat = DERSLER.map(function (d) { var k = st[d.id], p = k ? (k.d + 2.5) / (k.n + 5) : .5; return { d: d, g: d.w * (1 - p) }; }).sort(function (a, b) { return b.g - a.g; }).slice(0, 5);
  var denemeler = HM.gecmis.filter(function (x) { return x.mod === 'sinav' && x.c && x.c.length >= 20; }).slice(-15);
  var tavsiye = [];
  if (dil[0].n > 5 && oran(dil[0].d, dil[0].n) < 55) tavsiye.push('30 saniyenin altında çözdüğün sorularda başarın %' + oran(dil[0].d, dil[0].n) + '. Hızlı okuma hataya yol açıyor; kökü ve olumsuz ifadeyi iki kez oku.');
  if (olm.n > 4 && olm.p < olp.p - 10) tavsiye.push('Olumsuz köklü sorularda başarın (%' + olm.p + ') olumlulardan (%' + olp.p + ') belirgin düşük. "Değildir / yanlıştır" ifadelerinin altını çizme alışkanlığı edin; Test kur ekranında "Olumsuz kökler" kaynağıyla çalış.');
  if (bos > 0) tavsiye.push('HMGS\'de yanlış doğruyu götürmez; boş bıraktığın ' + bos + ' soruda eleyerek tahmin etmek beklenen puanı artırır. (Hâkim-savcı yazılısında ise 4 yanlış 1 doğruyu götürür.)');
  if (ned.bilgi && ned.bilgi / nt > .4) tavsiye.push('Yanlışlarının çoğu bilgi eksiğinden. Soru çözmeden önce zayıf konuların konu sayfalarını tekrar et.');
  if (ned.dikkat && ned.dikkat / nt > .25) tavsiye.push('Dikkatsizlik payı yüksek. Sınav salonunda her 30 soruda bir kısa kontrol molası ver; işaretle-dön özelliğini kullan.');
  if (!tavsiye.length) tavsiye.push('Dengeli ilerliyorsun. En yüksek puan fırsatı olan derslerden başlayarak devam et.');
  M.innerHTML = '<div class="hm-analiz">' +
    '<section class="hm-an-ust"><div class="hm-kart">' + gosterge(th.puan, A.baraj, 'tahmini puan') + '<p class="hm-alt">' + hep.length + ' cevaba dayalı · güven %' + th.guven + (HM.ayar.hedef ? ' · hedefin ' + HM.ayar.hedef : '') + '</p></div>' +
    '<div class="hm-kart"><h3>Deneme gelişimi</h3>' + (denemeler.length > 1 ? cizgi(denemeler.map(function (x) { var t = dokum(x.c).top; return oran(t.d, x.c.length); }), 420, 150) : '<p class="hm-alt">En az iki deneme (20+ soru) çözünce grafik çıkar.</p>') + '</div></section>' +
    '<section class="hm-kart hm-tavsiye"><h3>Strateji önerileri</h3><ul>' + tavsiye.map(function (t, i) { return '<li style="--i:' + i + '">' + X(t) + '</li>'; }).join('') + '</ul></section>' +
    '<section class="hm-sn-iki"><div class="hm-kart"><h3>Hız ve doğruluk</h3><p class="hm-alt">Çubuk: o süre diliminde çözülen soru sayısı · rakam: o dilimdeki başarı. İdeal tempo ~' + Math.round(ideal) + ' sn.</p><div class="hm-hist">' + dil.map(function (x, i) { var p = oran(x.d, x.n); return '<div style="--h:' + Math.round(x.n / dmax * 100) + '%;--i:' + i + '"><b class="' + (x.n ? sinif(p) : '') + '">' + (x.n ? '%' + p : '—') + '</b><i></i><span>' + x.ad + '</span><small>' + x.n + '</small></div>'; }).join('') + '</div></div>' +
    '<div class="hm-kart"><h3>Yanlış nedenlerin</h3><div class="hm-donut-k">' + donut + '</div></div></section>' +
    '<section class="hm-sn-iki"><div class="hm-kart"><h3>Soru türüne göre</h3><ul class="hm-bar">' +
      [['Olumlu kök', olp], ['Olumsuz kök (değildir/yanlıştır)', olm], ['Kolay', zr[0]], ['Orta', zr[1]], ['Zor', zr[2]]].map(function (x, i) { return '<li style="--i:' + i + ';--w:' + x[1].p + '%;--c:#3E3A7A"><span>' + x[0] + '</span><i class="' + sinif(x[1].p) + '"></i><b>%' + x[1].p + '</b><small>' + x[1].n + ' soru</small></li>'; }).join('') + '</ul></div>' +
    '<div class="hm-kart"><h3>En büyük puan fırsatları</h3><p class="hm-alt">Sınav ağırlığı × eksik oran: çalışırsan en çok puan getirecek dersler.</p><ol class="hm-firsat">' + firsat.map(function (x, i) { return '<li style="--i:' + i + ';--c:' + dersRenk(x.d.id) + '"><b>' + X(x.d.ad) + '</b><span>≈ +' + x.g.toFixed(1) + ' soru potansiyeli</span><button type="button" class="lx-btn ince" data-fd="' + x.d.id + '">Çalış</button></li>'; }).join('') + '</ol></div></section>' +
    '<section class="hm-kart"><h3>Ders bazında tablo</h3><div class="hm-tbl-k"><table class="lx-tbl hm-tbl"><thead><tr><th>Ders</th><th>HMGS</th><th>Çözülen</th><th>Başarı</th><th>Ort. süre</th></tr></thead><tbody>' + DERSLER.map(function (d) { var k = st[d.id], p = k ? oran(k.d, k.n) : null, ms = k && k.n ? Math.round(k.ms / k.n / 1000) : null; return '<tr><td><i class="hm-nokta" style="--c:' + dersRenk(d.id) + '"></i>' + X(d.ad) + '</td><td>' + d.w + '</td><td>' + (k ? k.n : 0) + '</td><td>' + (p == null ? '—' : '<span class="hm-pp ' + sinif(p) + '">%' + p + '</span>') + '</td><td' + (ms > ideal * 1.3 ? ' class="hm-yavas"' : '') + '>' + (ms == null ? '—' : ms + ' sn') + '</td></tr>'; }).join('') + '</tbody></table></div></section></div>';
  git(M);
  $$('[data-fd]', M).forEach(function (b) { b.onclick = function () { dersDetay(M, b.getAttribute('data-fd')); }; });
  sayacBaslat(M);
};

/* ---------------- AKILLI PLAN ---------------- */
var planKur = function () {
  var st = dersIstat(), gunluk = HM.ayar.gunluk || 40, kg = kalanGun(), bek = tekrarBekleyen().length, gunler = [];
  var agir = DERSLER.map(function (d) { var k = st[d.id], p = k ? (k.d + 2.5) / (k.n + 5) : .5; return { d: d, s: d.w * (1.15 - p) + (k ? 0 : 1.5) }; }).sort(function (a, b) { return b.s - a.s; });
  var sira = 0;
  for (var g = 0; g < 7; g++) {
    var t = new Date(Date.now() + g * GUN), haftaSonu = t.getDay() === 0 || t.getDay() === 6, gorev = [];
    if (g === 0 && bek) gorev.push({ tip: 'tekrar', ad: 'Aralıklı tekrar', n: Math.min(bek, 20), ac: bek + ' soru bekliyor' });
    if (haftaSonu && (g < 2 || t.getDay() === 6)) gorev.push({ tip: 'deneme', ad: kg != null && kg < 30 ? 'Tam HMGS denemesi' : 'Yarım deneme', n: kg != null && kg < 30 ? 120 : 60, ac: 'sınav koşullarında' });
    var kalan = gunluk - gorev.reduce(function (s, x) { return s + (x.tip === 'deneme' ? gunluk : x.n); }, 0);
    while (kalan > 0) { var a = agir[sira % 6]; sira++; var n = Math.min(kalan, Math.max(10, Math.round(gunluk / 2.5))); gorev.push({ tip: 'ders', ders: a.d.id, ad: a.d.ad, n: n, ac: 'öğrenerek çöz' }); kalan -= n; }
    gunler.push({ t: t, gorev: gorev });
  }
  return gunler;
};
var gunPlanHTML = function (gun) {
  var yapildi = HM.plan[gunKey(gun.t)] || {};
  return '<ol class="hm-gp">' + gun.gorev.map(function (x, i) { var ok = yapildi[i]; return '<li class="' + (ok ? 'ok' : '') + '" style="--i:' + i + (x.ders ? ';--c:' + dersRenk(x.ders) : '') + '"><i>' + (ok ? '✓' : x.tip === 'tekrar' ? '↻' : x.tip === 'deneme' ? '⏱' : '✎') + '</i><b>' + X(x.ad) + '</b><span>' + (x.tip === 'deneme' ? x.n + ' soru' : x.n + ' soru · ' + x.ac) + '</span>' + (gunKey(gun.t) === gunKey() ? '<button type="button" class="lx-btn ince" data-gorev="' + i + '">' + (ok ? 'Tekrar' : 'Başla') + '</button>' : '') + '</li>'; }).join('') + '</ol>';
};
var planBagla = function (M) {
  var gun = planKur()[0];
  $$('[data-gorev]', M).forEach(function (b) { b.onclick = function () {
    var i = +b.getAttribute('data-gorev'), x = gun.gorev[i], k = gunKey(); HM.plan[k] = HM.plan[k] || {}; HM.plan[k][i] = 1; kaydet();
    if (x.tip === 'tekrar') G.hmgs('defter', 'basla');
    else if (x.tip === 'deneme') hmgsBaslat(M, x.n === 120 ? 1 : .5, x.ad);
    else akis(M, sec(dersHavuz(x.ders), x.n), 'Plan · ' + x.ad, { ogren: true, mod: 'ogren' });
  }; });
};
var plan = function (M) {
  var gunler = planKur(), hedef = HM.ayar.gunluk || 40;
  /* ısı haritası: son 16 hafta */
  var bas = new Date(); bas.setHours(0, 0, 0, 0); bas = new Date(bas - (bas.getDay() + 6) % 7 * GUN - 15 * 7 * GUN);
  var hucre = ''; for (var i = 0; i < 16 * 7; i++) { var t = new Date(+bas + i * GUN), v = HM.seri[gunKey(t)] || 0, sv = v === 0 ? 0 : v < hedef / 3 ? 1 : v < hedef ? 2 : v < hedef * 2 ? 3 : 4; hucre += '<i class="s' + sv + (t > Date.now() ? ' gel' : '') + '" style="--i:' + i + '" title="' + t.toLocaleDateString('tr-TR') + ': ' + v + ' soru"></i>'; }
  var kutu = [0, 0, 0, 0, 0]; Object.keys(HM.kutu).forEach(function (id) { if (qBul(id)) kutu[Math.min(4, HM.kutu[id].k)]++; });
  M.innerHTML = '<div class="hm-plan"><section class="hm-kart hm-plan-ayar"><h3>Plan ayarları</h3><div class="hm-pa">' +
    '<label>Sınav tarihi<input type="date" data-pa="tarih" value="' + X(HM.ayar.tarih || '') + '"></label>' +
    '<label>Günlük soru hedefi<input type="number" min="10" max="300" step="5" data-pa="gunluk" value="' + hedef + '"></label>' +
    '<label>Hedef puan<input type="number" min="70" max="100" data-pa="hedef" value="' + (HM.ayar.hedef || 80) + '"></label></div>' +
    '<p class="hm-alt">Plan; sınav ağırlığı × zayıflık puanına göre dersleri sıralar, bekleyen tekrarları öne alır, hafta sonlarına deneme koyar. Sınava 30 günden az kaldıysa tam denemeye geçer.</p></section>' +
    '<section class="hm-hafta">' + gunler.map(function (g, i) { return '<div class="hm-gun' + (i ? '' : ' bugun') + '" style="--i:' + i + '"><span class="k">' + g.t.toLocaleDateString('tr-TR', { weekday: 'long' }) + '</span><b>' + g.t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) + '</b>' + gunPlanHTML(g) + '</div>'; }).join('') + '</section>' +
    '<section class="hm-sn-iki"><div class="hm-kart"><h3>Çalışma takvimi <small>son 16 hafta</small></h3><div class="hm-isi">' + hucre + '</div><p class="hm-lj">az <i class="s1"></i><i class="s2"></i><i class="s3"></i><i class="s4"></i> çok · seri: <b>' + seriGun() + ' gün</b></p></div>' +
    '<div class="hm-kart"><h3>Tekrar kutuları</h3><p class="hm-alt">Yanlış yaptığın soru 1. kutuya girer; doğru bildikçe 1, 3, 7 ve 14 gün arayla ilerler ve sonunda kutudan çıkar.</p><div class="hm-leit">' + [1, 2, 3, 4].map(function (k, i) { return '<div style="--i:' + i + ';--h:' + Math.min(100, kutu[k] * 8 + 8) + '%"><i></i><b>' + kutu[k] + '</b><span>' + k + '. kutu · ' + ARALIK[k] + ' gün</span></div>'; }).join('') + '</div><button type="button" class="lx-btn pri" data-git-s="defter">Tekrar et</button></div></section></div>';
  git(M);
  $$('[data-pa]', M).forEach(function (el) { el.onchange = function () { var k = el.getAttribute('data-pa'); HM.ayar[k] = k === 'tarih' ? el.value : Math.max(+el.min, Math.min(+el.max, +el.value || 0)); kaydet(); plan(M); }; });
  planBagla(M);
};

/* ---------------- YANLIŞ DEFTERİ ---------------- */
var defter = function (M, arg) {
  var ids = tekrarBekleyen(), tum = Object.keys(HM.kutu).filter(function (id) { return qBul(id); });
  if (arg === 'basla' && ids.length) { akis(M, ids.slice(0, 20).map(qBul), 'Aralıklı tekrar', { ogren: true, mod: 'tekrar' }); return; }
  var filtre = 'hepsi';
  var ciz = function () {
    var l = tum.filter(function (id) { return filtre === 'hepsi' || (filtre === 'bekleyen' && ids.indexOf(id) >= 0) || HM.neden[id] === filtre; });
    M.innerHTML = '<div class="hm-defter"><section class="hm-df-u"><div><span class="k">yanlış defteri</span><h3>' + tum.length + ' soru defterde · ' + ids.length + ' tekrar bekliyor</h3></div>' + (ids.length ? '<button type="button" class="lx-btn pri" data-bas>Tekrara başla (' + Math.min(20, ids.length) + ')</button>' : '') + '</section>' +
      '<div class="hm-seg hm-df-f">' + [['hepsi', 'Hepsi'], ['bekleyen', 'Bekleyen']].concat(NEDEN.map(function (n) { return [n[0], n[1]]; })).map(function (x) { return '<label><input type="radio" name="df" value="' + x[0] + '"' + (x[0] === filtre ? ' checked' : '') + '><span>' + x[1] + '</span></label>'; }).join('') + '</div>' +
      (l.length ? '<ol class="hm-yl">' + l.slice(0, 60).map(function (id) { var q = qBul(id), k = HM.kutu[id], n = NEDEN_AD[HM.neden[id]]; return '<li><button type="button" class="hm-yl-s" data-coz="' + id + '"><b>' + X(q.s.length > 160 ? q.s.slice(0, 158) + '…' : q.s) + '</b><small style="--c:' + dersRenk(q.ders) + '">' + X(dersAd(q.ders)) + ' · ' + k.k + '. kutu · ' + (k.t <= Date.now() ? 'şimdi' : new Date(k.t).toLocaleDateString('tr-TR')) + (n ? ' · ' + X(n[1]) : '') + '</small></button><div class="hm-yl-c" hidden></div></li>'; }).join('') + '</ol>' : '<p class="hm-alt">Bu filtrede soru yok.</p>') + '</div>';
    var bb = $('[data-bas]', M); if (bb) bb.onclick = function () { akis(M, ids.slice(0, 20).map(qBul), 'Aralıklı tekrar', { ogren: true, mod: 'tekrar' }); };
    $$('input[name="df"]', M).forEach(function (r) { r.onchange = function () { filtre = r.value; ciz(); }; });
    $$('[data-coz]', M).forEach(function (b) { b.onclick = function () { var cz = $('.hm-yl-c', b.closest('li')); if (!cz.hidden) { cz.hidden = true; return; } cz.innerHTML = cozumHTML(qBul(b.getAttribute('data-coz')), -1); cz.hidden = false; }; });
  };
  ciz();
};

/* ---------------- KAYNAK ---------------- */
var kaynak = function (M) {
  var say = {}; BANKA.forEach(function (q) { var k = say[q.ders] = say[q.ders] || { hmgs: 0, ek: 0, paket: 0 }; k[q.kaynak] = (k[q.kaynak] || 0) + 1; });
  M.innerHTML = '<div class="hm-kaynak"><section class="hm-kart"><h3>Sınav yapılandırması</h3><dl class="hm-dl"><dt>HMGS</dt><dd>' + A.soru + ' soru · ' + A.sure + ' dakika · ' + A.secenek + ' seçenek · başarı ' + A.baraj + ' puan · ' + X(A.yanlis) + '</dd><dt>Ayar sürümü</dt><dd>' + X(A.surum) + ' · ' + X(A.dogrulama.durum) + ' (' + X(A.dogrulama.tarih) + ')</dd><dt>Not</dt><dd>' + X(A.dogrulama.not) + '</dd><dt>Kaynaklar</dt><dd>' + A.kaynak.map(X).join('<br>') + '</dd>' +
    (HS ? '<dt>Hâkim-savcı</dt><dd>' + X(HS.surum) + ' · ' + X(HS.dogrulama) + '<br>' + HS.kaynak.map(X).join('<br>') + '</dd>' : '') + '</dl></section>' +
    '<section class="hm-kart"><h3>Soru bankası <small>' + BANKA.length + ' soru</small></h3><p class="hm-alt">HMGS bankası, ek banka ve 22 ders paketindeki konu kontrol soruları birleşir. Paket soruları konu başlığına göre HMGS dersine eşlenir (örneğin Miras ve Eşya → Medeni, Borçlar Özel → Borçlar, vergi usulü konuları → VUK).</p><div class="hm-tbl-k"><table class="lx-tbl hm-tbl"><thead><tr><th>Ders</th><th>HMGS</th><th>Bankada</th><th>Kaynak dağılımı</th></tr></thead><tbody>' +
    DERSLER.map(function (d) { var k = say[d.id] || {}, t = (k.hmgs || 0) + (k.ek || 0) + (k.paket || 0); return '<tr><td><i class="hm-nokta" style="--c:' + dersRenk(d.id) + '"></i>' + X(d.ad) + '</td><td>' + d.w + '</td><td><b>' + t + '</b></td><td><span class="hm-kd"><i style="--w:' + oran(k.hmgs || 0, t) + '%" class="a"></i><i style="--w:' + oran(k.ek || 0, t) + '%" class="b"></i><i style="--w:' + oran(k.paket || 0, t) + '%" class="c"></i></span></td></tr>'; }).join('') +
    '</tbody></table></div><p class="hm-lj"><i class="a"></i> HMGS bankası <i class="b"></i> ek banka <i class="c"></i> ders paketleri</p></section>' +
    '<p class="lx-not">İçerik taslaktır ve hukuk editörü onayı bekler. Madde metinlerinin güncel hâlini mevzuat.gov.tr\'den, sınav kurallarını ÖSYM ve Adalet Bakanlığı duyurularından kontrol et. LexLab bir eğitim aracıdır; hukuki görüş değildir.</p></div>';
};

/* ===================== HÂKİM-SAVCI MODU ===================== */
var hsyPuan = function (kayit, gygk) {
  var out = { test: [], alan: 0 };
  (kayit.bolum || []).forEach(function (b) {
    var c = kayit.c.slice(b.bas, b.bas + b.n), d = 0, y = 0, bs = 0;
    c.forEach(function (x) { var q = qBul(x.id); if (!q) return; if (x.s < 0) bs++; else if (x.s === q.d) d++; else y++; });
    var net = Math.max(0, d - y / 4); out.test.push({ ad: b.ad, id: b.id, n: b.n, d: d, y: y, b: bs, net: net });
  });
  var topNet = out.test.reduce(function (s, x) { return s + x.net; }, 0), topN = out.test.reduce(function (s, x) { return s + x.n; }, 0) || 1;
  out.alan = Math.round(topNet / topN * HS.alanPuan * 100) / 100;
  out.gygk = Math.max(0, Math.min(HS.gygk.puan, +gygk || 0));
  out.yazili = Math.round((out.alan + out.gygk) * 100) / 100;
  out.gecti = out.yazili >= HS.baraj;
  return out;
};
var hsy = function (M) {
  if (!HS) { M.innerHTML = '<p class="lx-not">Hâkim-savcı verisi yüklenemedi.</p>'; return; }
  var son = HM.hsy.deneme.slice(-1)[0], sonM = HM.hsy.mulakat.slice(-1)[0];
  var ks = HM.hsy.klasik, kSay = Object.keys(ks).length;
  M.innerHTML = '<div class="hm-hsy">' +
    '<section class="hm-hsy-u"><div class="hm-hsy-yol" aria-hidden="true">' +
      ['HMGS ≥ 70', 'Yazılı yarışma', 'Mülakat', 'Atama'].map(function (s, i) { return '<div style="--i:' + i + '"><i>' + (i + 1) + '</i><b>' + s + '</b></div>'; }).join('<span></span>') + '</div>' +
      '<div><span class="k">hâkim ve savcı yardımcılığı</span><h3>Yazılıdan mülakata tam prova</h3><p>Yazılı sınav iki oturumdur: Genel Yetenek-Genel Kültür (30) ile Ortak Alan Bilgisi (35) birlikte 80 dakika; Adli Yargı Testi (35) 50 dakika. Her testte <b>dört yanlış bir doğruyu götürür</b>. Yazılıda 70 alanlar mülakata çağrılır; nihai puan yazılının %70\'i ile mülakatın %30\'udur.</p></div></section>' +
    '<section class="hm-hsy-l">' +
      '<button type="button" class="hm-ss-k ana" data-hb="tam"><b>Yazılı simülasyon</b><span>2 oturum · 70 alan sorusu</span><small>Ortak Alan (43 dk) + Adli Yargı (50 dk)</small></button>' +
      '<button type="button" class="hm-ss-k" data-hb="ortak"><b>Ortak Alan Bilgisi</b><span>35 soru · 43 dk</span><small>Anayasa, İdare, İYUK, HMK, Medeni, Milletlerarası</small></button>' +
      '<button type="button" class="hm-ss-k" data-hb="adli"><b>Adli Yargı Testi</b><span>35 soru · 50 dk</span><small>Borçlar, Ceza, CMK, Ticaret, İş, İcra</small></button>' +
      '<button type="button" class="hm-ss-k mul" data-hb="mulakat"><b>Mülakat kurulu</b><span>5 soru · 7 kişilik kurul</span><small>5 ölçüt × 20 puan</small></button>' +
      '<button type="button" class="hm-ss-k kla" data-hb="klasik"><b>Klasik yazılı</b><span>' + L.HSY_KLASIK.length + ' olay · cevap şeması</span><small>adalet akademisi tarzı</small></button>' +
    '</section>' +
    '<section class="hm-sn-iki"><div class="hm-kart"><h3>Son yazılı</h3>' + (son ? '<div class="hm-hsy-son">' + halka(son.yazili / 100, son.yazili.toFixed(1)) + '<p>Alan <b>' + son.alan.toFixed(2) + '</b> / 80 · GY-GK <b>' + son.gygk + '</b> / 20<br><span class="' + (son.gecti ? 'iyi' : 'zay') + '">' + (son.gecti ? 'Mülakata çağrılma barajı geçildi' : 'Baraj altında') + '</span></p></div>' : '<p class="hm-alt">Henüz deneme yok.</p>') + '</div>' +
    '<div class="hm-kart"><h3>Son mülakat</h3>' + (sonM ? '<div class="hm-hsy-son">' + halka(sonM.top / 100, sonM.top) + '<p>' + HS.mulakat.olcut.map(function (o) { return X(o[0] === 'kavrama' ? 'Kavrama' : o[0] === 'liyakat' ? 'Liyakat' : o[0] === 'ozguven' ? 'Özgüven' : o[0] === 'kultur' ? 'Kültür' : 'Bilim') + ' ' + (sonM.p[o[0]] || 0); }).join(' · ') + (son ? '<br>Nihai tahmin: <b>' + (son.yazili * HS.mulakat.yazili + sonM.top * HS.mulakat.agirlik).toFixed(2) + '</b>' : '') + '</p></div>' : '<p class="hm-alt">Henüz mülakat provası yok.</p>') + '<p class="hm-alt">Klasik yazılı: ' + kSay + ' / ' + L.HSY_KLASIK.length + ' olay çalışıldı.</p></div></section>' +
    '<p class="lx-not">' + X(HS.puanNot) + ' ' + X(HS.gygk.not) + ' Parametreler ' + X(HS.surum) + ' esas alınarak hazırlandı; yeni ilan yayımlanınca teyit et.</p></div>';
  $$('[data-hb]', M).forEach(function (b) { b.onclick = function () {
    var t = b.getAttribute('data-hb');
    if (t === 'mulakat') return mulakat(M);
    if (t === 'klasik') return klasik(M);
    var ot = HS.oturum.filter(function (o) { return t === 'tam' || o.id === t; });
    salon(M, { ad: t === 'tam' ? 'Hâkim-savcı yazılı simülasyonu' : ot[0].ad, tip: 'hsy', goturur: 4,
      bolum: ot.map(function (o) { return { id: o.id, ad: o.ad, sorular: dagilimSec(o.dagilim), sure: o.sure, not: o.not }; }),
      sonra: function (kayit) { hsySonuc(M, kayit); } });
  }; });
};
var hsySonuc = function (M, kayit) {
  var gy = HM.hsy.gygk != null ? HM.hsy.gygk : 14, P = hsyPuan(kayit, gy);
  var ciz = function () {
    P = hsyPuan(kayit, gy);
    var eski = $('.hm-hsy-p', M); if (eski) eski.remove();
    M.insertAdjacentHTML('afterbegin', '<section class="hm-hsy-p hm-kart"><span class="k">hâkim-savcı yazılı puanı (yaklaşık)</span><div class="hm-hsy-pg">' + gosterge(Math.round(P.yazili), HS.baraj, 'yazılı puan') +
      '<div class="hm-hsy-t">' + P.test.map(function (x, i) { return '<div style="--i:' + i + '"><b>' + X(x.ad) + '</b><p><span class="d">' + x.d + ' D</span><span class="y">' + x.y + ' Y</span><span>' + x.b + ' B</span></p><strong>' + x.net.toFixed(2) + ' net</strong></div>'; }).join('') +
      '<label class="hm-gygk">GY-GK tahminin (0–20)<input type="number" min="0" max="20" step="0.5" value="' + gy + '" data-gy></label>' +
      '<p class="hm-hsy-f">Alan <b>' + P.alan.toFixed(2) + '</b> / 80 + GY-GK <b>' + P.gygk + '</b> / 20 = <b>' + P.yazili.toFixed(2) + '</b> · <span class="' + (P.gecti ? 'iyi' : 'zay') + '">' + (P.gecti ? 'mülakat barajı geçildi' : 'baraj (70) altında') + '</span></p>' +
      '<button type="button" class="lx-btn pri" data-mul>Mülakat provasına geç →</button></div></div><p class="lx-not">' + X(HS.puanNot) + '</p></section>');
    var inp = $('[data-gy]', M); inp.onchange = function () { gy = Math.max(0, Math.min(20, +inp.value || 0)); HM.hsy.gygk = gy; var s = HM.hsy.deneme[HM.hsy.deneme.length - 1]; if (s && s.t === kayit.t) { var p2 = hsyPuan(kayit, gy); s.gygk = p2.gygk; s.yazili = p2.yazili; s.gecti = p2.gecti; } kaydet(); ciz(); };
    $('[data-mul]', M).onclick = function () { mulakat(M); };
    sayacBaslat($('.hm-hsy-p', M));
  };
  HM.hsy.deneme.push({ t: kayit.t, alan: P.alan, gygk: P.gygk, yazili: P.yazili, gecti: P.gecti }); kaydet();
  sonucSahne(M, kayit, {});
  ciz();
};

/* ---------------- mülakat kurulu ---------------- */
var kurulSVG = function () {
  var K2 = window.LXKISI, uye = [
    { cins: 'E', ten: '#E2B48C', sac: '#2E2420', sacTip: 'kisa' }, { cins: 'K', ten: '#EBC6A2', sac: '#5A3A28', sacTip: 'topuz' }, { cins: 'E', ten: '#C9966E', sac: '#7C7C7C', sacTip: 'kisa' },
    { cins: 'E', ten: '#E7BD98', sac: '#1F1A17', sacTip: 'kisa' }, { cins: 'K', ten: '#D9A77F', sac: '#2A1E18', sacTip: 'uzun' }, { cins: 'E', ten: '#EAC09A', sac: '#9A9A9A', sacTip: 'kisa' }, { cins: 'K', ten: '#E0B08A', sac: '#6B4A33', sacTip: 'topuz' }];
  var s = '<svg class="hm-kurul" viewBox="0 0 700 250" role="img" aria-label="Yedi kişilik mülakat kurulu"><rect class="duvar" x="0" y="0" width="700" height="250"/><rect class="pano" x="250" y="14" width="200" height="40" rx="4"/><text x="350" y="40" class="pt">MÜLAKAT KURULU</text>';
  uye.forEach(function (u, i) {
    var x = 70 + i * 93, ic = K2 && K2.kisi ? K2.kisi(Object.assign({ x: 0, y: 0, olcek: .52, ifade: 'rahat', kiyafet: i === 3 ? '#2B2B3A' : '#3D4A5C' }, u)) : '<circle cx="0" cy="-120" r="26" fill="' + u.ten + '"/>';
    s += '<g class="hm-uye" data-uye="' + i + '" transform="translate(' + x + ' 232)"><g class="hm-uye-i">' + ic + '</g></g>';
  });
  s += '<rect class="masa" x="20" y="176" width="660" height="60" rx="6"/><rect class="masa-o" x="20" y="176" width="660" height="10" rx="4"/>';
  for (var j = 0; j < 7; j++) s += '<rect class="isim" x="' + (44 + j * 93) + '" y="196" width="52" height="16" rx="2"/>';
  return s + '</svg>';
};
var mulakat = function (M) {
  var O = HS.mulakat.olcut, havuz = L.HSY_MULAKAT;
  var sorular = O.map(function (o) { var h = havuz.filter(function (q) { return q[0] === o[0]; }); return h[Math.floor(Math.random() * h.length)]; }).filter(Boolean);
  var i = 0, puan = {}, tm = null, tanima = null;
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var ciz = function () {
    if (i >= sorular.length) return bitir();
    var q = sorular[i], uye = [0, 1, 2, 4, 5, 6][i % 6], sure = 120;
    M.innerHTML = '<div class="hm-mul"><div class="hm-mul-s">' + kurulSVG() + '<div class="hm-balon" style="--x:' + (70 + uye * 93) + '"><span class="k">' + (i + 1) + ' / ' + sorular.length + ' · ' + X(O.filter(function (o) { return o[0] === q[0]; })[0][1]) + '</span><p class="hm-yaz" data-yaz="' + X(q[1]) + '"></p></div></div>' +
      '<div class="hm-mul-c"><div class="hm-mul-sure"><svg viewBox="0 0 64 64" aria-hidden="true"><circle class="z" cx="32" cy="32" r="28"/><circle class="y" cx="32" cy="32" r="28"/></svg><b>2:00</b><small>cevap süresi</small></div>' +
      '<div class="hm-mul-not"><label for="hm-mn">Cevabını yaz ya da ana hatlarını not al</label><textarea id="hm-mn" rows="6" placeholder="Kurula ne söylerdin? Kısa, yapılandırılmış ve örnekli bir cevap kur."></textarea>' + (SR ? '<button type="button" class="lx-btn ince" data-mik aria-pressed="false">🎙 Sesli cevapla</button>' : '') + '</div>' +
      '<div class="lx-row"><button type="button" class="lx-btn pri" data-bitti>Cevabımı bitirdim</button></div></div><div class="hm-mul-d" hidden></div></div>';
    $$('.hm-uye', M).forEach(function (g) { g.classList.toggle('konusan', +g.getAttribute('data-uye') === uye); });
    var yz = $('[data-yaz]', M), metin = yz.getAttribute('data-yaz');
    if (RM()) yz.textContent = metin; else { var k = 0; var yazT = setInterval(function () { k += 2; yz.textContent = metin.slice(0, k); if (k >= metin.length) clearInterval(yazT); }, 22); }
    var C = 2 * Math.PI * 28, ys = $('.hm-mul-sure .y', M), bs = $('.hm-mul-sure b', M), t0 = Date.now(); ys.style.strokeDasharray = C.toFixed(1);
    clearInterval(tm); tm = setInterval(function () { var k = Math.max(0, sure - (Date.now() - t0) / 1000); bs.textContent = sureYaz(k); ys.style.strokeDashoffset = (C * (1 - k / sure)).toFixed(1); $('.hm-mul-sure', M).classList.toggle('az', k < 20); if (k <= 0) { clearInterval(tm); degerlendir(); } }, 500);
    G.simDur = function () { clearInterval(tm); if (tanima) try { tanima.stop(); } catch (e) { } };
    var mk = $('[data-mik]', M); if (mk) mk.onclick = function () {
      if (tanima) { try { tanima.stop(); } catch (e) { } tanima = null; mk.setAttribute('aria-pressed', 'false'); mk.textContent = '🎙 Sesli cevapla'; return; }
      try { tanima = new SR(); tanima.lang = 'tr-TR'; tanima.continuous = true; tanima.interimResults = false; var ta = $('#hm-mn', M);
        tanima.onresult = function (e) { for (var r = e.resultIndex; r < e.results.length; r++) if (e.results[r].isFinal) ta.value += (ta.value ? ' ' : '') + e.results[r][0].transcript; };
        tanima.onend = function () { tanima = null; if (mk.isConnected) { mk.setAttribute('aria-pressed', 'false'); mk.textContent = '🎙 Sesli cevapla'; } };
        tanima.start(); mk.setAttribute('aria-pressed', 'true'); mk.textContent = '■ Kaydı durdur'; } catch (e) { G.toast && G.toast('Sesli giriş bu tarayıcıda kullanılamıyor.'); }
    };
    $('[data-bitti]', M).onclick = degerlendir;
  };
  var degerlendir = function () {
    clearInterval(tm); if (tanima) try { tanima.stop(); } catch (e) { }
    var q = sorular[i], d = $('.hm-mul-d', M); $('[data-bitti]', M).disabled = true; $('#hm-mn', M).readOnly = true;
    d.hidden = false;
    d.innerHTML = '<h3>Kurulun beklediği</h3><p class="hm-alt">Cevabında hangilerine değindin? İşaretle; bu ölçütten alacağın puan buna göre hesaplanır.</p><div class="hm-mul-k">' + q[2].map(function (x, j) { return '<label style="--i:' + j + '"><input type="checkbox" data-mk> ' + X(x) + '</label>'; }).join('') + '</div>' +
      (q[3] && q[3].length ? '<h4>Kaçınılacaklar</h4><div class="hm-mul-k kac">' + q[3].map(function (x, j) { return '<label style="--i:' + j + '"><input type="checkbox" data-mx> ' + X(x) + ' <small>(bunu yaptım)</small></label>'; }).join('') + '</div>' : '') +
      '<div class="hm-mul-oz"><span>Ses tonu ve yapı</span><div class="hm-seg">' + [['0', 'Dağınık'], ['1', 'Yeterli'], ['2', 'Akıcı ve yapılandırılmış']].map(function (x, j) { return '<label><input type="radio" name="ses" value="' + x[0] + '"' + (j === 1 ? ' checked' : '') + '><span>' + x[1] + '</span></label>'; }).join('') + '</div></div>' +
      '<div class="lx-row"><button type="button" class="lx-btn pri" data-ileri>' + (i < sorular.length - 1 ? 'Sıradaki üye →' : 'Kurul kararını gör →') + '</button></div>';
    d.scrollIntoView && d.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' });
    $('[data-ileri]', d).onclick = function () {
      var ok = $$('[data-mk]', d).filter(function (x) { return x.checked; }).length, kc = $$('[data-mx]', d).filter(function (x) { return x.checked; }).length, ses = +d.querySelector('[name="ses"]:checked').value;
      var p = Math.round(Math.max(4, Math.min(20, 6 + 12 * ok / q[2].length + ses - kc * 3)));
      puan[q[0]] = p; i++; ciz();
    };
  };
  var bitir = function () {
    clearInterval(tm);
    var top = O.reduce(function (s, o) { return s + (puan[o[0]] || 0); }, 0), son = HM.hsy.deneme.slice(-1)[0];
    /* yedi üyenin notu: ortalama etrafında küçük sapma */
    var notlar = []; for (var u = 0; u < 7; u++) notlar.push(Math.max(0, Math.min(100, Math.round(top + (Math.random() * 8 - 4)))));
    var ort = Math.round(notlar.reduce(function (s, x) { return s + x; }, 0) / 7);
    HM.hsy.mulakat.push({ t: Date.now(), top: ort, p: puan }); kaydet();
    M.innerHTML = '<div class="hm-mul hm-mul-son"><div class="hm-mul-s">' + kurulSVG() + '<div class="hm-notlar">' + notlar.map(function (x, j) { return '<span style="--x:' + (70 + j * 93) + ';--i:' + j + '" class="' + sinif(x) + '">' + x + '</span>'; }).join('') + '</div></div>' +
      '<section class="hm-kart"><div class="hm-hsy-pg">' + gosterge(ort, HS.mulakat.baraj, 'mülakat ortalaması') + '<div><ul class="hm-bar">' + O.map(function (o, j) { var p = puan[o[0]] || 0; return '<li style="--i:' + j + ';--w:' + (p * 5) + '%;--c:#3E3A7A"><span>' + X(o[1]) + '</span><i class="' + sinif(p * 5) + '"></i><b>' + p + ' / 20</b></li>'; }).join('') + '</ul>' +
      (son ? '<p class="hm-hsy-f">Nihai tahmin: yazılı ' + son.yazili.toFixed(2) + ' × %70 + mülakat ' + ort + ' × %30 = <b>' + (son.yazili * HS.mulakat.yazili + ort * HS.mulakat.agirlik).toFixed(2) + '</b></p>' : '<p class="hm-alt">Nihai puanı görmek için bir yazılı simülasyonu da çöz.</p>') +
      '<p class="' + (ort >= HS.mulakat.baraj ? 'iyi' : 'zay') + '"><b>' + (ort >= HS.mulakat.baraj ? 'Mülakat barajı (70) geçildi.' : 'Mülakat barajının (70) altında.') + '</b></p></div></div><p class="lx-not">' + X(HS.mulakat.not) + ' Bu prova öz değerlendirmeye dayanır; gerçek kurulun takdiri farklıdır.</p></section>' +
      '<div class="lx-row"><button type="button" class="lx-btn" data-yeni>Yeni kurul</button><button type="button" class="lx-btn pri" data-hsy>Hâkim-savcı paneline dön</button></div></div>';
    $('[data-yeni]', M).onclick = function () { mulakat(M); };
    $('[data-hsy]', M).onclick = function () { G.hmgs('hsy'); };
    sayacBaslat(M);
  };
  M.innerHTML = '<div class="hm-mul-g"><div class="hm-mul-s">' + kurulSVG() + '</div><div class="hm-kart"><span class="k">mülakat provası</span><h3>Yedi kişilik kurulun karşısındasın</h3><p>Beş üye sırayla birer soru soracak; her ölçüt için bir soru. Her soruya 2 dakikan var. Cevabını yazabilir' + (SR ? ' ya da mikrofonla sesli verebilirsin' : '') + '. Sonra kurulun beklediği noktalarla kendini değerlendirirsin.</p><ol class="hm-olcut">' + O.map(function (o) { return '<li>' + X(o[1]) + ' <small>20 puan</small></li>'; }).join('') + '</ol><button type="button" class="lx-btn pri" data-basla>Kurula gir</button></div></div>';
  $('[data-basla]', M).onclick = ciz;
};

/* ---------------- klasik yazılı ---------------- */
var klasik = function (M, sec2) {
  var Kl = L.HSY_KLASIK;
  if (sec2 == null) {
    M.innerHTML = '<div class="hm-kla"><div class="hm-bas"><button type="button" class="lx-btn ince" data-hsy>← Hâkim-savcı</button><h3>Klasik yazılı</h3><p class="hm-alt">Adalet Akademisi ve yazılı sınav tarzı olaylar. Süre önerisi 25 dakika; cevabını yaz, sonra cevap şemasını açıp kontrol listesiyle puanla.</p></div><ol class="hm-kla-l">' +
      Kl.map(function (k, i) { var r = HM.hsy.klasik[i]; return '<li style="--i:' + i + ';--c:' + dersRenk(k.ders) + '"><button type="button" data-k="' + i + '"><small>' + X(dersAd(k.ders)) + '</small><b>' + X(k.ad) + '</b>' + (r && r.p != null ? '<em class="' + sinif(r.p) + '">%' + r.p + '</em>' : '') + '</button></li>'; }).join('') + '</ol></div>';
    $('[data-hsy]', M).onclick = function () { G.hmgs('hsy'); };
    $$('[data-k]', M).forEach(function (b) { b.onclick = function () { klasik(M, +b.getAttribute('data-k')); }; });
    return;
  }
  var k = Kl[sec2], r = HM.hsy.klasik[sec2] = HM.hsy.klasik[sec2] || {}, t0 = Date.now(), tm = null;
  M.innerHTML = '<div class="hm-kla" style="--c:' + dersRenk(k.ders) + '"><div class="hm-bas"><button type="button" class="lx-btn ince" data-geri>← Olaylar</button><span class="hm-kla-sure">⏱ <b>0:00</b> / 25:00</span></div>' +
    '<article class="hm-kagit hm-kla-a"><span class="k">' + X(dersAd(k.ders)) + ' · klasik yazılı</span><h3>' + X(k.ad) + '</h3><p class="hm-kla-o">' + X(k.olay) + '</p><p class="hm-kla-s"><b>Soru:</b> ' + X(k.soru) + '</p>' +
    '<label class="hm-kla-c">Cevabın <small data-kel>0 kelime</small><textarea rows="12" placeholder="Olayı hukuki nitelendir, uygulanacak normu belirt, unsurları tek tek uygula ve sonuca bağla.">' + X(r.c || '') + '</textarea></label>' +
    '<div class="lx-row"><button type="button" class="lx-btn pri" data-sema>Cevap şemasını aç</button></div><div class="hm-kla-cz" hidden></div></article></div>';
  var ta = $('textarea', M), kel = $('[data-kel]', M), sb = $('.hm-kla-sure b', M);
  var say = function () { kel.textContent = (ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0) + ' kelime'; };
  ta.oninput = say; say(); ta.onchange = function () { r.c = ta.value.slice(0, 12000); kaydet(); };
  tm = setInterval(function () { var s = (Date.now() - t0) / 1000; sb.textContent = sureYaz(s); sb.parentNode.classList.toggle('az', s > 1500); }, 1000);
  G.simDur = function () { clearInterval(tm); };
  $('[data-geri]', M).onclick = function () { clearInterval(tm); r.c = ta.value.slice(0, 12000); kaydet(); klasik(M); };
  $('[data-sema]', M).onclick = function () {
    this.disabled = true; r.c = ta.value.slice(0, 12000); kaydet();
    var cz = $('.hm-kla-cz', M); cz.hidden = false;
    cz.innerHTML = '<h4>Cevap şeması</h4><ol class="hm-adim">' + k.cozum.map(function (c, i) { return '<li style="--i:' + (i + 1) + '"><span>' + (i + 1) + '</span><div><b>' + X(c[0]) + '</b><p>' + (G.metinHTML ? G.metinHTML(c[1]) : X(c[1])) + '</p></div></li>'; }).join('') + '</ol>' +
      '<h4>Kendini değerlendir</h4><div class="hm-mul-k">' + k.kontrol.map(function (c, i) { return '<label style="--i:' + i + '"><input type="checkbox" data-kk> ' + X(c) + '</label>'; }).join('') + '</div><div class="lx-row"><button type="button" class="lx-btn pri" data-kp>Puanla</button><span class="hm-kla-p" aria-live="polite"></span></div>';
    $('[data-kp]', cz).onclick = function () { var n = $$('[data-kk]', cz).filter(function (x) { return x.checked; }).length, p = Math.round(n / k.kontrol.length * 100); r.p = Math.max(r.p || 0, p); kaydet(); $('.hm-kla-p', cz).innerHTML = 'Puan: <b class="' + sinif(p) + '">%' + p + '</b>' + (p >= 70 ? ' · iyi bir sınav cevabı' : ' · eksik unsurları konu sayfasından tekrar et'); };
  };
};

/* eski giriş noktaları yeni merkeze yönlensin */
G.hmgsEski = eskiHmgs;
})();
