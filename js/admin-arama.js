/* ==========================================================================
   Acadex · Yönetim paneli · GOOGLE ARAMA (js/admin-arama.js), 26.12.2026
   Search Console verisi panelde: özet, aramalar ve sayfalar, fırsat listesi.
   Sunucu: supabase/functions/google-arama (elle deploy; gizli anahtar GOOGLE_SA_JSON).
   Bağlı değilse kurulum adımları çizilir: servis hesabı alan adını DNS TXT ile kendisi
   doğrular, çünkü Search Console "Kullanıcı ekle" servis hesabını tanımıyor.
   Bu sayfa yalnız okur; dizine ekleme isteği Search Console'dan yapılır (API'si yok).
   ========================================================================== */
(function () {
  'use strict';
  var A = window.AXADM; if (!A) return;
  var X = A.X, NF = A.NF, $ = A.$, sb = A.sb, toast = A.toast;
  var Z = { gun: 28, v: null, sekme: 'aramalar', q: '', hepsi: false, istek: 0 };
  var ISLEV = 'google-arama';

  /* ---------- saf yardımcılar (tests/admin-arama.js da kullanır) ---------- */
  var ctr = function (r) { return r && r.gor ? r.tik / r.gor : 0; };
  var yuzde = function (o) { return '%' + (o * 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 }); };
  var siraYaz = function (s) { return s == null ? '—' : Number(s).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); };
  /* değişim: sayıda yüzde (önceki 0 ise "yeni"), sırada basamak farkı (küçülmesi iyidir) */
  var degisim = function (simdi, once, tur) {
    if (tur === 'sira') { if (simdi == null || once == null) return null; var f = Math.round((once - simdi) * 10) / 10; return { iyi: f > 0 ? 1 : f < 0 ? -1 : 0, m: f === 0 ? 'değişmedi' : siraYaz(Math.abs(f)) + ' basamak ' + (f > 0 ? 'yükseldi' : 'düştü') }; }
    if (!once) return simdi ? { iyi: 1, m: 'önceki dönemde yoktu' } : null;
    var y = (simdi - once) / once; return { iyi: y > 0 ? 1 : y < 0 ? -1 : 0, m: y === 0 ? 'değişmedi' : yuzde(Math.abs(y)) + (y > 0 ? ' arttı' : ' azaldı') };
  };
  var yolYaz = function (u) { try { var p = new URL(u); return decodeURIComponent(p.pathname) || '/'; } catch (e) { return String(u || ''); } };
  var guvenli = function (u) { return /^https:\/\/([a-z0-9-]+\.)*acadex\.com\.tr(\/|$)/i.test(String(u || '')) ? u : ''; };
  /* fırsat: (a) 11-20. sıradaki aramalar (ikinci sayfa), (b) ilk 10'da olup %2'den az tıklananlar. Az görünen arama tesadüf olabilir: eşik dönemle büyür */
  var esik = function (gun) { return gun <= 7 ? 5 : gun <= 28 ? 10 : 30; };
  var firsatlar = function (l, gun) {
    var e = esik(gun), o = [];
    (l || []).forEach(function (r) { if (r.gor < e || r.sira == null) return; if (r.sira > 10 && r.sira <= 20) o.push({ r: r, tur: 'yakin' }); else if (r.sira <= 10 && ctr(r) < 0.02) o.push({ r: r, tur: 'tik' }); });
    return o.sort(function (a, b) { return b.r.gor - a.r.gor; });
  };
  var suz = function (l, q) { q = String(q || '').toLocaleLowerCase('tr').trim(); return !q ? l : l.filter(function (r) { return String(r.ad).toLocaleLowerCase('tr').indexOf(q) >= 0; }); };
  /* günlük dizi: Google görünmeyen günü yollamaz → 0 ile doldurulur; önceki dönem aynı uzunlukta */
  var gunler = function (bas, n) { var o = [], t = Date.parse(bas + 'T00:00:00Z'); for (var i = 0; i < n; i++) o.push(new Date(t + i * 864e5).toISOString().slice(0, 10)); return o; };
  var seriKur = function (v, k) { var m = {}; (v.seri || []).forEach(function (s) { m[s.g] = s[k]; }); var al = function (g) { return m[g] || 0; }; var a = gunler(v.donem.bas, v.gun); return { g: a, y: a.map(al), o: gunler(v.donem.oBas, v.gun).map(al) }; };
  var gunAd = function (g) { return new Date(g + 'T00:00:00Z').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', timeZone: 'UTC' }); };
  var ustSinir = function (m) { if (m <= 4) return 4; var u = Math.pow(10, Math.floor(Math.log10(m))), k = [1, 2, 4, 5, 8, 10]; for (var i = 0; i < k.length; i++) if (k[i] * u >= m) return k[i] * u; return 10 * u; };

  /* ---------- sunucu ---------- */
  var cagir = async function (govde) {
    var r = await sb.functions.invoke(ISLEV, { body: govde });
    if (r.error) {
      var ic = null; try { ic = r.error.context && (await r.error.context.json()); } catch (e) { /* gövde yok */ }
      var durum = r.error.context && r.error.context.status, h = new Error((ic && ic.error) || 'Sunucuya ulaşılamadı.');
      h.kod = (ic && ic.kod) || (durum === 404 || !durum ? 'islev_yok' : 'google'); throw h;
    }
    return r.data;
  };

  /* ---------- kurulum ---------- */
  var adimKart = function (n, b, ic) { return '<div class="card"><h2>' + n + '. ' + b + '</h2>' + ic + '</div>'; };
  var ISLEV_AD = '<b>' + ISLEV + '</b>';
  var kurulum = function (m, h) {
    if (h && h.kod === 'islev_yok') { m.innerHTML = '<div class="card"><h2>Sunucu bağlantısı kurulmamış</h2><p class="sub">Supabase → Edge Functions bölümünde ' + ISLEV_AD + ' adında bir işlev aç ve <b>supabase/functions/google-arama/index.ts</b> dosyasının içeriğini yapıştırıp yayınla. Sonra bu sayfayı yenile.</p><button type="button" class="btn blue" data-gar="yenile">Yeniden dene</button></div>'; }
    else if (h && (h.kod === 'anahtar_yok' || h.kod === 'anahtar_bozuk')) { m.innerHTML = '<div class="card"><h2>' + (h.kod === 'anahtar_yok' ? 'Google anahtarı girilmemiş' : 'Google anahtarı okunamadı') + '</h2><p class="sub">Supabase → Edge Functions → Secrets bölümünde <b>GOOGLE_SA_JSON</b> adıyla bir gizli anahtar ekle. Değer olarak indirdiğin JSON dosyasının tamamını, ilk { ve son } dahil yapıştır. Anahtarı bu panele ya da başka bir yere yazma.</p><button type="button" class="btn blue" data-gar="yenile">Yeniden dene</button></div>'; }
    else if (h) { m.innerHTML = '<div class="card"><h2>Google verisi alınamadı</h2><p class="err">' + X(h.message) + '</p><button type="button" class="btn blue" data-gar="yenile">Yeniden dene</button></div>'; }
    else {
      m.innerHTML = adimKart(1, 'Doğrulama kodunu al', '<p class="sub">Servis hesabı, sitenin sana ait olduğunu alan adına eklenen bir TXT kaydıyla doğrular.</p><div id="gar-txt"><button type="button" class="btn blue" data-gar="jeton">Kodu göster</button></div>') +
        adimKart(2, 'Cloudflare\'e ekle', '<p class="sub">Cloudflare → acadex.com.tr → DNS → Records → Add record. Type: <b>TXT</b>, Name: <b>@</b>, Content: yukarıdaki kod. Daha önce eklediğin Google kaydını silme, ikisi birlikte durmalı.</p>') +
        adimKart(3, 'Bağlantıyı tamamla', '<p class="sub">Kaydı ekledikten birkaç dakika sonra bas.</p><button type="button" class="btn blue" data-gar="dogrula">Google\'a bağla</button><p class="err gar-h" id="gar-hata" role="alert" hidden></p>');
    }
  };

  /* ---------- çizim ---------- */
  var kpi = function (ad, deger, d) { return '<div class="kpi"><div class="k">' + ad + '</div><div class="v">' + deger + '</div><div class="s">' + (d ? '<span class="gar-d ' + (d.iyi > 0 ? 'iyi' : d.iyi < 0 ? 'kotu' : '') + '">' + (d.iyi > 0 ? '▲ ' : d.iyi < 0 ? '▼ ' : '') + X(d.m) + '</span>' : 'karşılaştırma yok') + '</div></div>'; };
  var grafik = function (v, k, ad) {
    var S = seriKur(v, k), W = 560, H = 190, L = 44, R = 12, U = 12, B = 28, ust = ustSinir(Math.max.apply(null, S.y.concat(S.o))), n = S.y.length;
    var x = function (i) { return L + (n > 1 ? i / (n - 1) : 0.5) * (W - L - R); }, y = function (d) { return H - B - d / ust * (H - B - U); };
    var yol = function (l) { return l.map(function (d, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(d).toFixed(1); }).join(''); };
    var iz = [0, ust / 2, ust].map(function (d) { return '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(d) + '" y2="' + y(d) + '" class="iz"/><text x="' + (L - 8) + '" y="' + (y(d) + 4) + '" text-anchor="end">' + NF(d) + '</text>'; }).join('');
    var et = [0, Math.floor((n - 1) / 2), n - 1].map(function (i, j) { return '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="' + ['start', 'middle', 'end'][j] + '">' + X(gunAd(S.g[i])) + '</text>'; }).join('');
    return '<div class="card gar-g" data-gar-g="' + k + '"><h2>' + ad + '</h2><div class="gar-l" aria-hidden="true"><span><i></i>bu dönem</span><span><i class="o"></i>önceki dönem</span></div><div class="gar-sv"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + X(ad + ', günlük. Bu dönem toplam ' + NF(v.toplam[k]) + ', önceki dönem ' + NF(v.once[k])) + '">' + iz + et +
      '<path d="' + yol(S.o) + '" class="ob"/><path d="' + yol(S.y) + '" class="yb"/><line class="im" y1="' + U + '" y2="' + (H - B) + '" hidden/><circle class="nk" r="5" hidden/></svg><div class="gar-ip" hidden></div></div></div>';
  };
  var grafikBagla = function (m) {
    m.querySelectorAll('[data-gar-g]').forEach(function (kart) {
      var k = kart.getAttribute('data-gar-g'), S = seriKur(Z.v, k), sv = kart.querySelector('svg'), im = kart.querySelector('.im'), nk = kart.querySelector('.nk'), ip = kart.querySelector('.gar-ip'), n = S.y.length, ust = ustSinir(Math.max.apply(null, S.y.concat(S.o)));
      var gizle = function () { im.setAttribute('hidden', ''); nk.setAttribute('hidden', ''); ip.hidden = true; };
      sv.addEventListener('pointermove', function (e) {
        var r = sv.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * 560, i = Math.max(0, Math.min(n - 1, Math.round((px - 44) / 504 * (n - 1)))), x = 44 + (n > 1 ? i / (n - 1) : 0.5) * 504, y = 162 - S.y[i] / ust * 150;
        im.removeAttribute('hidden'); nk.removeAttribute('hidden'); im.setAttribute('x1', x); im.setAttribute('x2', x); nk.setAttribute('cx', x); nk.setAttribute('cy', y);
        ip.hidden = false; ip.innerHTML = '<b>' + X(gunAd(S.g[i])) + '</b><span>' + NF(S.y[i]) + '</span><small>önceki dönem ' + NF(S.o[i]) + '</small>'; ip.style.left = (x / 560 * 100) + '%'; ip.classList.toggle('sol', x > 300);
      });
      sv.addEventListener('pointerleave', gizle); sv.addEventListener('pointercancel', gizle);
    });
  };
  var SATIR = 25;
  var tablo = function () {
    var v = Z.v, say = Z.sekme === 'sayfalar', l = suz(v[Z.sekme], Z.q), g = Z.hepsi ? l : l.slice(0, SATIR);
    if (!l.length) return '<p class="muted gar-bos">' + (v[Z.sekme].length ? 'Bu aramaya uyan kayıt yok.' : 'Bu dönemde kayıt yok.') + '</p>';
    return '<div class="tbl-w"><table><thead><tr><th>' + (say ? 'Sayfa' : 'Arama') + '</th><th class="gar-s">Tıklama</th><th class="gar-s">Görünme</th><th class="gar-s hide-sm">Tıklanma oranı</th><th class="gar-s">Sıra</th><th class="hide-sm">Önceki döneme göre</th></tr></thead><tbody>' +
      g.map(function (r) { var d = degisim(r.gor, r.once && r.once.gor), u = say && guvenli(r.ad), a = say ? yolYaz(r.ad) : r.ad;
        return '<tr><td class="gar-ad">' + (u ? '<a href="' + X(u) + '" target="_blank" rel="noopener">' + X(a) + '</a>' : X(a)) + '</td><td class="gar-s"><b>' + NF(r.tik) + '</b></td><td class="gar-s">' + NF(r.gor) + '</td><td class="gar-s hide-sm">' + yuzde(ctr(r)) + '</td><td class="gar-s">' + siraYaz(r.sira) + '</td><td class="hide-sm"><small class="muted">' + (d ? 'görünme ' + X(d.m) : '—') + '</small></td></tr>'; }).join('') +
      '</tbody></table></div>' + (l.length > SATIR ? '<button type="button" class="btn ghost sm gar-dh" data-gar="hepsi">' + (Z.hepsi ? 'İlk ' + SATIR + ' kaydı göster' : 'Hepsini göster (' + NF(l.length) + ')') + '</button>' : '');
  };
  var firsatHtml = function () {
    var l = firsatlar(Z.v.aramalar, Z.gun).slice(0, 20);
    if (!l.length) return '<p class="muted gar-bos">Şimdilik fırsat yok. Bir aramanın listeye girmesi için bu dönemde en az ' + esik(Z.gun) + ' kez görünmesi gerekir.</p>';
    return '<div class="tbl-w"><table><thead><tr><th>Arama</th><th class="gar-s">Görünme</th><th class="gar-s">Tıklama</th><th class="gar-s">Sıra</th><th>Ne yapmalı?</th></tr></thead><tbody>' + l.map(function (f) {
      var r = f.r, u = guvenli(r.sayfa), s = u ? '<a href="' + X(u) + '" target="_blank" rel="noopener">' + X(yolYaz(u)) + '</a>' : 'bu aramada çıkan sayfa';
      return '<tr><td class="gar-ad"><b>' + X(r.ad) + '</b></td><td class="gar-s">' + NF(r.gor) + '</td><td class="gar-s">' + NF(r.tik) + '</td><td class="gar-s">' + siraYaz(r.sira) + '</td><td class="gar-ne">' + (f.tur === 'yakin' ? 'İlk sayfaya yakın. ' + s + ' sayfasını bu konuda zenginleştir ve başka sayfalardan bağlantı ver.' : 'Görünüyor ama az tıklanıyor. ' + s + ' sayfasının başlığını ve açıklamasını bu aramaya göre yeniden yaz.') + '</td></tr>'; }).join('') + '</tbody></table></div>';
  };
  var ciz = function (m) {
    var v = Z.v, t = v.toplam, o = v.once;
    var ust = '<div class="tools gar-ust"><div class="gar-gun" role="group" aria-label="Dönem">' + [[7, '7 gün'], [28, '28 gün'], [90, '90 gün']].map(function (g) { return '<button type="button" class="btn sm' + (g[0] === Z.gun ? ' blue' : ' ghost') + '" data-gar-gun="' + g[0] + '" aria-pressed="' + (g[0] === Z.gun) + '">' + g[1] + '</button>'; }).join('') + '</div><small class="muted">' + X(gunAd(v.donem.bas)) + ' - ' + X(gunAd(v.donem.son)) + ' · Google verisi birkaç gün geriden gelir</small></div>';
    if (!t.gor && !o.gor) { m.innerHTML = ust + '<div class="card"><h2>Bağlantı kuruldu, veri bekleniyor</h2><p class="sub">Bu dönemde Google\'dan gelen kayıt yok. Site yeni doğrulandıysa ilk sayılar birkaç gün içinde burada görünür.</p><p><a class="btn ghost" href="https://search.google.com/search-console?resource_id=sc-domain%3Aacadex.com.tr" target="_blank" rel="noopener">Search Console\'u aç</a></p></div>'; return; }
    m.innerHTML = ust + '<div class="kpis">' + kpi('Tıklama', NF(t.tik), degisim(t.tik, o.tik)) + kpi('Görünme', NF(t.gor), degisim(t.gor, o.gor)) + kpi('Tıklanma oranı', yuzde(ctr(t)), o.gor ? degisim(ctr(t), ctr(o)) : null) + kpi('Ortalama sıra', siraYaz(t.sira), degisim(t.sira, o.sira, 'sira')) + '</div>' +
      '<div class="gar-iki">' + grafik(v, 'tik', 'Günlük tıklama') + grafik(v, 'gor', 'Günlük görünme') + '</div>' +
      '<div class="card"><h2>Fırsatlar</h2><p class="sub">11-20. sırada kalan aramalar ile ilk 10\'da olup %2\'den az tıklananlar. En çok görünen üstte.</p>' + firsatHtml() + '</div>' +
      '<div class="card"><h2>Aramalar ve sayfalar</h2><div class="tools"><div class="gar-gun" role="group" aria-label="Liste">' + [['aramalar', 'Aramalar'], ['sayfalar', 'Sayfalar']].map(function (s) { return '<button type="button" class="btn sm' + (s[0] === Z.sekme ? ' blue' : ' ghost') + '" data-gar-sek="' + s[0] + '" aria-pressed="' + (s[0] === Z.sekme) + '">' + s[1] + '</button>'; }).join('') + '</div><label class="fld grow">Ara<input class="in" id="gar-q" value="' + X(Z.q) + '" placeholder="kelime ya da sayfa adresi"></label></div><div id="gar-t">' + tablo() + '</div><p class="muted gar-not">Google, çok az kişinin yaptığı aramaları gizlilik için listelemez; bu yüzden listedeki sayıların toplamı üstteki toplamdan az olabilir.</p></div>';
    grafikBagla(m);
  };
  /* geç gelen yanıt yeni seçimi ezmez; kullanıcı başka sayfaya geçtiyse çizilmez */
  var yukle = async function (m) {
    var no = ++Z.istek; var eski = function () { return no !== Z.istek || !m.querySelector || !document.getElementById('gar-kok'); };
    var k = $('#gar-kok', m); k.setAttribute('aria-busy', 'true'); if (!k.innerHTML) k.innerHTML = '<div class="card"><p class="muted gar-bos">Google\'dan veri alınıyor…</p></div>';
    try {
      if (!Z.v) { var d = await cagir({ islem: 'durum' }); if (eski()) return; if (!d.bagli) { kurulum(k, null); return; } }
      var r = await cagir({ islem: 'veri', gun: Z.gun }); if (eski()) return; Z.v = r.veri; ciz(k);
    } catch (e) { if (eski()) return; Z.v = null; kurulum(k, e.kod === 'bagli_degil' ? null : e); }
    finally { if (no === Z.istek && k) k.removeAttribute('aria-busy'); }
  };
  var tikla = async function (m, e) {
    var k = $('#gar-kok', m), g = e.target.closest('[data-gar-gun]'), s = e.target.closest('[data-gar-sek]'), b = e.target.closest('[data-gar]');
    if (g) { Z.gun = +g.getAttribute('data-gar-gun'); Z.hepsi = false; k.querySelectorAll('[data-gar-gun]').forEach(function (x) { var on = x === g; x.classList.toggle('blue', on); x.classList.toggle('ghost', !on); x.setAttribute('aria-pressed', on); }); return yukle(m); }
    if (s) { Z.sekme = s.getAttribute('data-gar-sek'); Z.hepsi = false; Z.q = ''; ciz(k); var y = k.querySelector('[data-gar-sek="' + Z.sekme + '"]'); if (y) y.focus(); return; }
    if (!b) return; var is = b.getAttribute('data-gar');
    if (is === 'hepsi') { Z.hepsi = !Z.hepsi; $('#gar-t', k).innerHTML = tablo(); return; }
    if (is === 'yenile') { Z.v = null; k.innerHTML = ''; return yukle(m); }
    if (is === 'kopya') { try { await navigator.clipboard.writeText($('#gar-kod', k).value); toast('Kod kopyalandı.'); } catch (x) { $('#gar-kod', k).select(); toast('Kodu seçtim, Ctrl+C ile kopyala.'); } return; }
    b.disabled = true; var hata = $('#gar-hata', k); if (hata) hata.hidden = true;
    try {
      if (is === 'jeton') { var d = await cagir({ islem: 'jeton' }), t = $('#gar-txt', k); if (t) t.innerHTML = '<div class="tools"><label class="fld grow">TXT değeri<input class="in" id="gar-kod" readonly value="' + X(d.txt) + '"></label><button type="button" class="btn ghost" data-gar="kopya">Kopyala</button></div>'; return; }
      if (is === 'dogrula') { var r = await cagir({ islem: 'dogrula' }); if (r.bagli) { toast('Google Arama bağlandı.'); k.innerHTML = ''; return yukle(m); } throw new Error('Doğrulama tamamlandı ama site henüz hesaba eklenmedi. Birkaç dakika sonra yeniden dene.'); }
    } catch (er) { if (hata) { hata.textContent = er.message; hata.hidden = false; } else toast(er.message, true); }
    finally { b.disabled = false; }
  };
  A.VIEWS.arama = async function (m) {
    m.innerHTML = '<div id="gar-kok"></div>'; var kok = $('#gar-kok', m), t0 = 0; Z.v = null;
    kok.addEventListener('click', function (e) { tikla(m, e); });
    kok.addEventListener('input', function (e) { if (e.target.id !== 'gar-q') return; var d = e.target.value; clearTimeout(t0); t0 = setTimeout(function () { Z.q = d; Z.hepsi = false; var t = $('#gar-t', kok); if (t && Z.v) t.innerHTML = tablo(); }, 180); });
    await yukle(m);
  };
  window.AXARAMA_TEST = { ctr: ctr, degisim: degisim, firsatlar: firsatlar, suz: suz, seriKur: seriKur, gunler: gunler, guvenli: guvenli, yolYaz: yolYaz, esik: esik, ustSinir: ustSinir, yuzde: yuzde };
})();
