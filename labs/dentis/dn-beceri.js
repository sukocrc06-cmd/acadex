/* ==========================================================================
   ACADEX DENTİS LAB · Beceri istasyonu (labs/dentis/dn-beceri.js), 06.12.2026
   Alt bölümler (#!beceri/<alt>):
     okluzyon  · 3B alt çene hareketleri: MIP, lateral, protrüzyon, çiğneme döngüsü; temas izleri ve rehberlik
     curuk     · 3B çürük ve pulpitis filmi (voksel 36): plaktan apikal lezyona, sonra kanal tedavisi
     anestezi  · 3B fantomda 8 lokal anestezi tekniği; keşif ve 7 klinik görev
     detartraj · 3B alt ön dişlerin lingualinde diş taşı: Gracey küreti / ultrasonik uç, açı ve su
     orto      · 2B sefalometri (9 nokta, SNA-SNB-ANB) ve Angle molar sınıflaması
   3B sahneler dn-sinema.js'te (ES modülü, window.DNSIN). İlerleme anahtarları: beceri.{okluzyon, curuk, anestezi, detartraj, sefalo, angle}
   ========================================================================== */
(function () {
  'use strict';
  var DN = window.DN, C = DN.core, X = C.X;
  var el = null, alt = 'okluzyon', v3 = null, sinSoz = null, ortoKip = 'sefalo';
  var ALT = [['okluzyon', 'Çiğneme ve oklüzyon'], ['curuk', 'Çürük filmi'], ['anestezi', 'Lokal anestezi'], ['detartraj', 'Detartraj'], ['orto', 'Ortodonti']];

  var CSS = '' +
    '.bc-alt{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}' +
    '.bc-g{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(290px,1fr);gap:18px;align-items:start}@media(max-width:980px){.bc-g{grid-template-columns:1fr}}' +
    '.bc-3b{position:relative;height:min(64vh,600px);min-height:380px;border-radius:22px;overflow:hidden;border:1.5px solid #F1CBC6;background:radial-gradient(ellipse at 50% 35%,#FDFBF8,#EAF4F2 60%,#D2E6E2)}' +
    '.bc-3b.koyu{background:radial-gradient(ellipse at 50% 40%,#1D2A4A,#0D1838 70%);border-color:#24345C}' +
    '.bc-yuk{position:absolute;inset:0;display:grid;place-items:center;text-align:center;font-weight:600;color:var(--muted);padding:20px}' +
    '.bc-alty{position:absolute;left:12px;right:12px;bottom:12px;padding:11px 14px;border-radius:14px;background:rgba(13,24,56,.86);backdrop-filter:blur(8px);color:#F2F6FB;font-size:14px;line-height:1.5;pointer-events:none;animation:dn3-in .4s both}.bc-alty b{color:#7FF0C8}' +
    '.bc-alty:empty{display:none}' +
    '.bc-etk{position:absolute;left:0;top:0;padding:3px 8px;border-radius:8px;background:rgba(13,24,56,.82);color:#fff;font:700 11.5px "Instrument Sans",sans-serif;white-space:nowrap}.bc-etk.kucuk{font-size:10.5px;padding:2px 6px}' +
    '.bc-p h3{margin:0 0 6px}.bc-p .sub{margin:0 0 12px}.bc-dug{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.bc-dug .btn{min-height:36px}' +
    '.bc-rap{margin-top:10px;padding:12px 14px;border-radius:14px;background:var(--bg2,#F4F7F8);font-size:14px;line-height:1.55}.bc-rap:empty{display:none}' +
    '.bc-evre{display:flex;flex-direction:column;gap:4px;margin:8px 0}.bc-evre button{display:flex;gap:10px;align-items:center;text-align:left;padding:7px 10px;border-radius:11px;border:1.5px solid transparent;background:transparent;font:600 13.5px inherit;color:inherit;cursor:pointer}.bc-evre button i{flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font:700 11px "JetBrains Mono",monospace;background:#E5ECEB}.bc-evre button.on{border-color:var(--teal,#1FA595);background:#EAF6F4}.bc-evre button.on i{background:var(--teal,#1FA595);color:#fff}.bc-evre button.ok i{background:#BFE8DF}' +
    '.bc-ph{position:absolute;right:12px;top:12px;width:190px;padding:8px 10px;border-radius:12px;background:rgba(255,255,255,.9);font:600 11.5px "JetBrains Mono",monospace;color:#0D1838;display:none}.bc-ph svg{display:block;width:100%;height:auto}' +
    '.bc-sl{display:flex;align-items:center;gap:10px;margin:10px 0;font-size:13.5px;font-weight:600}.bc-sl input[type=range]{flex:1;accent-color:var(--teal,#1FA595)}.bc-sl output{min-width:44px;text-align:right;font-family:"JetBrains Mono",monospace}' +
    '.bc-olc{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0}.bc-olc div{padding:9px;border-radius:12px;background:var(--bg2,#F4F7F8);text-align:center}.bc-olc b{display:block;font:700 19px "JetBrains Mono",monospace}.bc-olc span{font-size:11.5px;color:var(--muted)}' +
    '.bc-uyari{min-height:22px;font-size:13px;font-weight:600;color:#B4111E}' +
    '.bc-gorev{padding:12px 14px;border-radius:14px;background:#FFF6E6;border:1.5px solid #F2D79A;margin:8px 0;font-size:14.5px}.bc-gorev b{font-size:16px}' +
    '.bc-tek{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.bc-tek .chip{font-size:12.5px}' +
    '.bc-2b{border-radius:22px;overflow:hidden;border:1.5px solid #D6E3E1;background:#F7FBFB}.bc-2b svg{display:block;width:100%;height:auto}' +
    '.bc-karne{list-style:none;padding:0;margin:8px 0;display:flex;flex-direction:column;gap:4px}.bc-karne li{display:flex;gap:8px;align-items:center;padding:6px 10px;border-radius:10px;background:var(--bg2,#F4F7F8);font-size:13px}.bc-karne li i{flex:none;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;background:#E5ECEB;font:700 10.5px "JetBrains Mono",monospace;font-style:normal}.bc-karne li.tamam i{background:var(--teal,#1FA595);color:#fff}.bc-karne li b{margin-left:auto;font:600 11.5px "JetBrains Mono",monospace;color:var(--muted)}' +
    '.bc-sec{display:flex;flex-direction:column;gap:6px;margin:8px 0}.bc-sec button{padding:10px 12px;border-radius:12px;border:1.5px solid #D6E3E1;background:#fff;font:600 14px inherit;text-align:left;cursor:pointer}.bc-sec button.ok{border-color:#23895A;background:#E8F6EE}.bc-sec button.no{border-color:#B4111E;background:#FDECEE}.bc-sec button[disabled]{cursor:default}' +
    '@media(max-width:640px){.bc-alty{left:8px;right:8px;bottom:8px;font-size:12.5px;padding:9px 11px}.bc-ph{width:150px}}';

  /* ------------------------------------------------------------ yardımcılar */
  var $ = function (s) { return el.querySelector(s); };
  var sahneYok = function () { if (v3) { try { v3.yok(); } catch (e) { } v3 = null; } };
  var sinema = function () {
    if (!sinSoz) sinSoz = DN.uc().then(function () { return window.DNSIN ? window.DNSIN : import('./dn-sinema.js').then(function () { return window.DNSIN; }); }).catch(function (e) { sinSoz = null; throw e; });
    return sinSoz;
  };
  var gor = function (k) { var g = C.ls.get('beceri.gor.' + k, {}); return g; };
  var gorEkle = function (k, a, n) { var g = gor(k); g[a] = 1; C.ls.set('beceri.gor.' + k, g); var s = Object.keys(g).length; C.kaydet('beceri', k, Math.min(100, s / n * 100)); return s; };
  var alty = function (m) { var a = $('[data-alty]'); if (a) a.innerHTML = m || ''; };
  var kur3 = function (fn, sonra, koyu) {
    var kap = $('[data-bc3]'); if (!kap) return;
    if (koyu) kap.classList.add('koyu');
    var yazi = function (m) { var y = kap.querySelector('.bc-yuk'); if (y) y.innerHTML = m; };
    if (!DN.webgl || !DN.webgl()) { yazi('Bu cihazda 3B (WebGL) açılamadı.<br>Tarayıcının donanım hızlandırmasını açıp yeniden dene.'); return; }
    var benim = alt;
    sinema().then(function (S) {
      if (alt !== benim || !el.contains(kap)) return;
      var y = kap.querySelector('.bc-yuk'); if (y) y.remove();
      sahneYok();
      try { v3 = S[fn](kap, {}); } catch (e) { yazi('3B sahne kurulamadı (' + X(e.message) + ').'); return; }
      if (sonra) sonra(v3, S);
    }).catch(function (e) { yazi('3B yüklenemedi (' + X(e.message) + ').'); });
  };
  var cerceve = function (panel, koyu) {
    return '<div class="bc-g"><div><div class="bc-3b' + (koyu ? ' koyu' : '') + '" data-bc3><div class="bc-yuk">3B sahne hazırlanıyor…</div><div class="bc-alty" data-alty></div><div class="bc-ph" data-ph></div></div></div><div class="card bc-p">' + panel + '</div></div>';
  };

  /* ------------------------------------------------------------ OKLÜZYON */
  var okluzyon = function () {
    var p = '<p class="k">Gnatoloji</p><h3>Çiğneme ve oklüzyon</h3><p class="sub">Alt çeneyi hareket ettir. Her duruşta dişler birbirine değene kadar kapanır; mavi ve kırmızı izler artikülasyon kâğıdının bıraktığı temaslardır.</p>' +
      '<div class="bc-dug"><button type="button" class="btn s" data-ok="kapan">Kapat (MIP)</button><button type="button" class="btn s g" data-ok="ac">Aç</button></div>' +
      '<div class="bc-dug"><button type="button" class="btn s g" data-ok="sag">◂ Sağ lateral</button><button type="button" class="btn s g" data-ok="sol">Sol lateral ▸</button><button type="button" class="btn s g" data-ok="ileri">Protrüzyon</button></div>' +
      '<div class="bc-dug"><button type="button" class="btn s t" data-ok="cigne" data-taraf="sag">▶ Sağda çiğne</button><button type="button" class="btn s t" data-ok="cigne" data-taraf="sol">▶ Solda çiğne</button><button type="button" class="btn s g" data-ok="dur">■ Dur</button></div>' +
      '<p class="k" style="margin-top:12px">Bakış</p><div class="seg" role="group" aria-label="Kamera"><button type="button" class="chip" data-gorus="on">Ön</button><button type="button" class="chip" data-gorus="sag">Sağ</button><button type="button" class="chip" data-gorus="sol">Sol</button><button type="button" class="chip" data-gorus="ust">Üst</button></div>' +
      '<label class="bc-sl"><input type="checkbox" data-katman="diseti" checked> Diş eti</label>' +
      '<div class="bc-rap" data-rap></div>' +
      '<p class="sub" style="margin-top:10px;font-size:12.5px">İdeal: MIP\'te dengeli arka temaslar; lateralde çalışan tarafta kanin rehberliği ya da grup fonksiyonu, denge tarafında temas yok; protrüzyonda kesiciler yönetir ve arka dişler ayrılır.</p>';
    el.querySelector('[data-bc]').innerHTML = cerceve(p);
    kur3('okluzyon', function () { alty('<b>Ağız açık.</b> Önce “Kapat (MIP)” ile maksimum interkuspal pozisyonu gör, sonra lateral hareketleri dene.'); });
  };
  var okRapor = function (k) {
    return function (r, n) {
      if (!r) return;
      var rp = $('[data-rap]'); if (rp) rp.innerHTML = '<b>' + X(r.baslik) + '</b>' + (n != null ? ' <span class="mono" style="font-size:12px;color:var(--muted)">' + n + ' temas noktası</span>' : '') + '<br>' + X(r.metin);
      alty('<b>' + X(r.baslik) + '.</b> ' + X(r.metin));
      var s = gorEkle('okluzyon', k, 5); C.live(r.baslik);
      if (s === 5) C.toast('Bütün çene hareketlerini inceledin.');
    };
  };

  /* ------------------------------------------------------------ ÇÜRÜK FİLMİ */
  var curuk = function () {
    var E = (window.DNSIN && window.DNSIN.EVRE) || [];
    var p = '<p class="k">Kariyoloji ve endodonti</p><h3>Çürük ve pulpitis filmi</h3><p class="sub">Alt birinci büyük azı yanaktan bakılan yarısı kesik. Film evreleri kendiliğinden ilerler; istediğin evreye atlayabilir, sahneyi döndürebilirsin.</p>' +
      '<div class="bc-dug"><button type="button" class="btn s" data-cf="oynat">❚❚ Duraklat</button><button type="button" class="btn s g" data-cf="geri">◂ Önceki</button><button type="button" class="btn s g" data-cf="ileri">Sonraki ▸</button><button type="button" class="btn s g" data-cf="bas">↺ Baştan</button></div>' +
      '<div class="bc-evre" data-evre>' + E.map(function (e, i) { return '<button type="button" data-cfe="' + i + '"><i>' + (i + 1) + '</i>' + X(e.ad) + '</button>'; }).join('') + '</div>' +
      '<div class="bc-rap" data-rap></div>';
    el.querySelector('[data-bc]').innerHTML = cerceve(p, true);
    kur3('curukFilm', function (v, S) {
      var ev = $('[data-evre]'); if (ev && !ev.children.length) ev.innerHTML = S.EVRE.map(function (e, i) { return '<button type="button" data-cfe="' + i + '"><i>' + (i + 1) + '</i>' + X(e.ad) + '</button>'; }).join('');
      v.dinle(function (i, e) {
        if (!el) return;
        C.$$('[data-cfe]', el).forEach(function (b) { var j = +b.getAttribute('data-cfe'); b.classList.toggle('on', j === i); if (gor('curuk')[j]) b.classList.add('ok'); });
        var rp = $('[data-rap]'); if (rp) rp.innerHTML = '<b>' + (i + 1) + ' · ' + X(e.ad) + '</b><br>' + X(e.alt);
        alty('<b>' + X(e.ad) + '.</b> ' + X(e.alt));
        gorEkle('curuk', i, S.EVRE.length);
        var ph = $('[data-ph]'); if (ph) ph.style.display = e.k === 'asit' ? 'block' : 'none';
      });
      phDongu(v);
    }, true);
  };
  /* Stephan eğrisi: şekerden sonra plak pH'ı düşer, 5,5 kritik eşiğin altında mine çözünür */
  var phDongu = function (v) {
    var iz = [], t0 = performance.now();
    var k = function () {
      if (!v3 || v3 !== v || !el) return;
      var ph = $('[data-ph]');
      if (ph && ph.style.display === 'block') {
        var d = v.ph(); iz.push(d); if (iz.length > 120) iz.shift();
        var yol = iz.map(function (q, i) { return (i ? 'L' : 'M') + (i * 1.5).toFixed(1) + ' ' + ((7.2 - q) * 30).toFixed(1); }).join('');
        ph.innerHTML = 'plak pH ' + d.toFixed(1).replace('.', ',') + (d < 5.5 ? ' · <span style="color:#B4111E">mine çözünüyor</span>' : '') + '<svg viewBox="0 0 180 80"><rect width="180" height="80" fill="#F4F7F8" rx="6"/><path d="M0 ' + ((7.2 - 5.5) * 30) + 'H180" stroke="#B4111E" stroke-dasharray="4 3"/><text x="176" y="' + ((7.2 - 5.5) * 30 - 3) + '" text-anchor="end" font-size="9" fill="#B4111E">5,5 kritik</text><path d="' + yol + '" fill="none" stroke="#1FA595" stroke-width="2.2"/></svg>';
      } else iz = [];
      requestAnimationFrame(k);
    };
    requestAnimationFrame(k);
  };

  /* ------------------------------------------------------------ ANESTEZİ */
  var AN = { kip: 'kesif', g: 0, sec: [], dogru: 0, bitti: false };
  var anestezi = function () {
    var p = '<p class="k">Ağız cerrahisi · anestezi</p><h3>Lokal anestezi</h3>' +
      '<div class="seg" role="group" aria-label="Kip"><button type="button" class="chip" data-ank="kesif" aria-pressed="' + (AN.kip === 'kesif') + '">Keşfet</button><button type="button" class="chip" data-ank="gorev" aria-pressed="' + (AN.kip === 'gorev') + '">Klinik görev (7)</button></div>' +
      '<div data-anp></div>';
    el.querySelector('[data-bc]').innerHTML = cerceve(p);
    anPanel();
    kur3('anestezi', function (v) {
      anPanel();
      v.sec(function (k) { if (AN.kip === 'kesif') anYap(k); else anSec(k); });
      alty(AN.kip === 'kesif' ? '<b>Sarı noktalar enjeksiyon hedefleri.</b> Birine dokun: enjektör yaklaşır, aspirasyon yapılır, anestezik yayılır ve uyuşan dişler mavi parlar.' : '<b>Görev:</b> ' + X(window.DNSIN.GOREV[AN.g].is) + ' için gereken enjeksiyon noktalarını seç.');
      if (AN.kip === 'gorev') v.vurgula(AN.sec);
    });
  };
  var anPanel = function () {
    var kap = $('[data-anp]'); if (!kap) return; var S = window.DNSIN;
    var T = S ? S.TEKNIK : [], G = S ? S.GOREV : [];
    if (AN.kip === 'kesif') {
      kap.innerHTML = '<p class="sub">Bir tekniğe dokun ya da sahnedeki noktayı seç.</p><div class="bc-tek">' + T.map(function (t) { return '<button type="button" class="chip" data-tk="' + t.k + '" aria-pressed="' + !!gor('anestezi')[t.k] + '">' + X(t.ad) + '</button>'; }).join('') + '</div><div class="bc-rap" data-rap></div>';
      return;
    }
    if (AN.bitti) {
      var pct = Math.round(AN.dogru / G.length * 100);
      kap.innerHTML = C.karne ? C.karne(pct, 'Anestezi görevleri', [], AN.dogru + '/' + G.length + ' görevde doğru teknik seçimi.') + '<div class="bc-dug"><button type="button" class="btn s" data-an-yeni>Yeniden</button></div>' : '<b>' + AN.dogru + '/' + G.length + '</b>';
      return;
    }
    var g = G[AN.g];
    kap.innerHTML = '<div class="bc-gorev"><span class="k">Görev ' + (AN.g + 1) + '/' + G.length + '</span><br><b>' + X(g.is) + '</b><br><span style="font-size:13px">Pulpayı ve gerekiyorsa yumuşak dokuyu uyuşturacak enjeksiyonları seç (birden fazla olabilir).</span></div>' +
      '<div class="bc-tek">' + T.map(function (t) { return '<button type="button" class="chip" data-ts="' + t.k + '" aria-pressed="' + (AN.sec.indexOf(t.k) >= 0) + '">' + X(t.ad) + '</button>'; }).join('') + '</div>' +
      '<div class="bc-dug"><button type="button" class="btn s" data-an-uygula' + (AN.sec.length ? '' : ' disabled') + '>Uygula</button></div><div class="bc-rap" data-rap></div>';
  };
  var anYap = function (k) {
    var S = window.DNSIN, t = S.TEKNIK.filter(function (x) { return x.k === k; })[0]; if (!t || !v3) return;
    C.$$('[data-tk]', el).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-tk') === k || !!gor('anestezi')[b.getAttribute('data-tk')])); });
    var rp = $('[data-rap]'); if (rp) rp.innerHTML = '<b>' + X(t.ad) + '</b><br>' + X(t.d);
    alty('<b>' + X(t.ad) + '.</b> Enjektör yaklaşıyor' + (k === 'psa' || k === 'ianb' ? '; damar yakın: önce aspirasyon…' : '…'));
    v3.yap(k, function () { alty('<b>' + X(t.ad) + '.</b> ' + (t.dis.length ? 'Uyuşan dişler (mavi): ' + t.dis.join(', ') + '.' : 'Yalnız yumuşak doku uyuşur; dişlerin pulpası etkilenmez.')); });
    gorEkle('anestezi', k, S.TEKNIK.length);
  };
  var anSec = function (k) {
    if (AN.bitti) return; var i = AN.sec.indexOf(k); if (i >= 0) AN.sec.splice(i, 1); else AN.sec.push(k);
    if (v3) v3.vurgula(AN.sec); anPanel();
  };
  var anUygula = function () {
    var S = window.DNSIN, g = S.GOREV[AN.g], a = AN.sec.slice().sort().join(','), b = g.dogru.slice().sort().join(','), ok = a === b;
    if (ok) AN.dogru++;
    var ad = function (k) { return S.TEKNIK.filter(function (t) { return t.k === k; })[0].ad; };
    var neden = g.dogru.map(function (k) { var t = S.TEKNIK.filter(function (x) { return x.k === k; })[0]; return '<b>' + X(t.ad) + ':</b> ' + X(t.d); }).join('<br>');
    var rp = $('[data-rap]');
    C.$$('[data-ts],[data-an-uygula]', el).forEach(function (x) { x.disabled = true; });
    if (rp) rp.innerHTML = (ok ? '<b style="color:#23895A">Doğru.</b> ' : '<b style="color:#B4111E">Eksik ya da fazla.</b> Doğrusu: ' + g.dogru.map(ad).map(X).join(' + ') + '.<br>') + '<div style="margin-top:6px;font-size:13px">' + neden + '</div><div class="bc-dug"><button type="button" class="btn s" data-an-sonra>' + (AN.g + 1 >= S.GOREV.length ? 'Sonuç' : 'Sonraki görev') + '</button></div>';
    if (v3) { v3.vurgula(g.dogru); v3.yap(g.dogru[0]); }
  };
  var anSonra = function () {
    var S = window.DNSIN; AN.g++; AN.sec = [];
    if (AN.g >= S.GOREV.length) { AN.bitti = true; C.kaydet('beceri', 'anestezi', Math.max(Object.keys(gor('anestezi')).length / 8 * 100 * 0.5, AN.dogru / S.GOREV.length * 100)); }
    if (v3) { v3.sifirla(); v3.vurgula([]); }
    anPanel(); if (!AN.bitti) alty('<b>Görev:</b> ' + X(S.GOREV[AN.g].is) + ' için gereken enjeksiyon noktalarını seç.');
  };

  /* ------------------------------------------------------------ DETARTRAJ */
  var DT = { arac: 'kurete', aci: 75, su: true, bitti: false, maxTravma: 0 };
  var detartraj = function () {
    DT.bitti = false;
    var p = '<p class="k">Periodontoloji</p><h3>Detartraj</h3><p class="sub">Alt ön dişlerin dil tarafında diş taşı birikmiş. Aleti dişin üstünde gezdir, basılı tutup çekerek taşları kaldır.</p>' +
      '<div class="seg" role="group" aria-label="Alet"><button type="button" class="chip" data-arac="kurete" aria-pressed="' + (DT.arac === 'kurete') + '">Gracey küreti</button><button type="button" class="chip" data-arac="ultrasonik" aria-pressed="' + (DT.arac === 'ultrasonik') + '">Ultrasonik uç</button></div>' +
      '<label class="bc-sl"><span data-aci-ad>' + (DT.arac === 'kurete' ? 'Bıçak–diş açısı' : 'Uç–diş açısı') + '</span><input type="range" min="0" max="120" step="1" value="' + DT.aci + '" data-aci><output data-aci-o>' + DT.aci + '°</output></label>' +
      '<label class="bc-sl" data-su-sat' + (DT.arac === 'kurete' ? ' hidden' : '') + '><input type="checkbox" data-su' + (DT.su ? ' checked' : '') + '> Su spreyi</label>' +
      '<div class="bc-uyari" data-uyari aria-live="polite"></div>' +
      '<div class="bc-olc"><div><b data-o-temiz>0%</b><span>temizlik</span></div><div><b data-o-kalan>–</b><span>kalan taş</span></div><div><b data-o-travma>0</b><span>diş eti travması</span></div></div>' +
      '<div class="bc-dug"><button type="button" class="btn s g" data-dt="sifirla">↺ Yeniden</button><button type="button" class="btn s g" data-dt="oto">▶ Bana göster</button></div>' +
      '<div class="bc-rap" data-rap>' + aletBilgi() + '</div>';
    el.querySelector('[data-bc]').innerHTML = cerceve(p);
    kur3('detartraj', function (v) {
      v.arac(DT.arac); v.aci(DT.aci); v.su(DT.su);
      v.dinle(dtDurum);
      alty('<b>Lingual yüzeyler.</b> Sarımsı birikintiler diş taşı. Aleti üstüne getir; sol tuşu basılı tutup kısa çekme hareketleriyle temizle. Sahneyi döndürmek için boş alanda sürükle.');
    });
  };
  var aletBilgi = function () {
    return DT.arac === 'kurete' ? '<b>Gracey küreti</b>: tek kesici kenarlı, bölgeye özel kürettir. Bıçak yüzü dişe 70–80° açıyla yerleştirilir; 45°\'nin altı taşı cilalar (burnish), 90°\'nin üstü diş etini keser. Kuvvet kısa, kontrollü çekme darbeleriyle uygulanır.'
      : '<b>Ultrasonik uç</b>: 25–40 kHz titreşir; kavitasyon ve su akışıyla taşı parçalar. Uç yüzeye neredeyse paralel (0–15°) ve hafif basınçla gezdirilir; su spreyi ucu soğutur, kapalıysa ısı dokuya ve pulpaya zarar verir.';
  };
  var dtDurum = function (d) {
    if (!el) return;
    if (d.uyari) { var u = $('[data-uyari]'); if (u) { u.textContent = d.uyari; clearTimeout(dtDurum.t); dtDurum.t = setTimeout(function () { if (u) u.textContent = ''; }, 2600); } return; }
    if (d.temiz == null) return;
    var s = function (q, v) { var x = $(q); if (x) x.textContent = v; };
    s('[data-o-temiz]', d.temiz + '%'); s('[data-o-kalan]', d.kalan); s('[data-o-travma]', Math.round(d.travma));
    if (d.kalan === 0 && !DT.bitti && !DT.oto) {
      DT.bitti = true;
      var tr = Math.max(0, 100 - d.travma * 12), pct = Math.round(70 + tr * 0.3);
      C.kaydet('beceri', 'detartraj', pct);
      var rp = $('[data-rap]'); if (rp) rp.innerHTML = '<b>Temizlik tamam.</b> Süre ' + d.sure + ' sn, diş eti travması ' + Math.round(d.travma) + '. Puan ' + pct + '. ' + (d.travma > 2 ? 'Açıyı 90°\'nin altında tut: diş eti kesilmesin.' : 'Atravmatik çalıştın.') + ' Son adımda yüzey polisajla düzleştirilir; pürüzlü yüzey yeniden plak tutar.';
      C.toast('Detartraj tamamlandı · ' + pct);
    }
    if (d.kalan === 0 && DT.oto) { DT.oto = false; }
  };

  /* ------------------------------------------------------------ ORTODONTİ (2B) */
  var SEFALO = [
    { id: 'S', ad: 'Sella', d: 'Sella tursikanın (hipofiz çukuru) geometrik merkezi.', x: 300, y: 210 },
    { id: 'N', ad: 'Nasion', d: 'Frontonazal sütürün en ön noktası.', x: 548, y: 190 },
    { id: 'Or', ad: 'Orbitale', d: 'Orbita alt kenarının en alt noktası.', x: 510, y: 250 },
    { id: 'Po', ad: 'Porion', d: 'Dış kulak yolunun en üst noktası.', x: 225, y: 262 },
    { id: 'A', ad: 'A noktası', d: 'Üst çene ön konkavitesinin en derin noktası (subspinale).', x: 538, y: 352 },
    { id: 'B', ad: 'B noktası', d: 'Alt çene ön konkavitesinin en derin noktası (supramentale).', x: 523, y: 451 },
    { id: 'Pog', ad: 'Pogonion', d: 'Çene ucunun en ön noktası.', x: 533, y: 487 },
    { id: 'Me', ad: 'Menton', d: 'Mandibula simfizinin en alt noktası.', x: 510, y: 514 },
    { id: 'Go', ad: 'Gonion', d: 'Mandibula köşesinin en dış, alt-arka noktası.', x: 300, y: 455 }
  ];
  var NORM = { SNA: [82, 2], SNB: [80, 2], ANB: [2, 2] };
  var aci = function (P, Q, R) { var a1 = Math.atan2(P.y - Q.y, P.x - Q.x), a2 = Math.atan2(R.y - Q.y, R.x - Q.x), d = Math.abs(a1 - a2) * 180 / Math.PI; return d > 180 ? 360 - d : d; };
  var sefaloOlc = function (n) { var sna = aci(n.S, n.N, n.A), snb = aci(n.S, n.N, n.B), anb = sna - snb; return { SNA: sna, SNB: snb, ANB: anb, iskelet: anb > 4 ? 'II' : anb < 0 ? 'III' : 'I' }; };
  var ANGLE = [
    { id: 'I', ad: 'Sınıf I (nötrookluzyon)', d: 'Üst 1. moların meziobukkal tüberkülü alt 1. moların bukkal oluğuna oturur. Çapraşıklık ya da diş dizilim bozukluğu olabilir.' },
    { id: 'II', ad: 'Sınıf II (distookluzyon)', d: 'Alt molar, üst molara göre distalde: üst MB tüberkül alt moların bukkal oluğunun mezialine düşer. 1. bölümde üst kesiciler protrüziv, 2. bölümde retrüzivdir.' },
    { id: 'III', ad: 'Sınıf III (meziookluzyon)', d: 'Alt molar, üst molara göre mezialde: üst MB tüberkül alt bukkal oluğun distaline düşer. Ön çapraz kapanış sık eşlik eder.' }
  ];
  var angleSinif = function (k) { return k < -0.25 ? 'II' : k > 0.25 ? 'III' : 'I'; };
  var KAFA = '<g stroke="#6F8784" stroke-width="2.5" fill="none" stroke-linejoin="round">' +
    '<path d="M150 330C110 200 200 60 360 50 470 44 545 100 552 180L548 190" fill="#EEF4F3"/>' +
    '<path d="M548 190Q560 198 572 210Q584 236 590 262Q598 280 594 290Q584 298 590 306Q600 318 590 324Q570 330 556 338Q540 346 538 352Q540 364 546 376Q552 386 552 392" fill="#EEF4F3"/>' +
    '<path d="M150 330C170 380 210 400 240 400L258 300C252 280 238 272 226 274" fill="#E4EDEC"/>' +
    '<ellipse cx="500" cy="212" rx="44" ry="38" fill="#DCE7E5"/><path d="M290 262C340 252 420 250 470 256" stroke-width="8" stroke="#C9D8D5"/>' +
    '<path d="M282 214C286 196 314 196 318 214" stroke-width="3"/>' +
    '<ellipse cx="225" cy="270" rx="13" ry="10" fill="#F7FBFB"/>' +
    '<path d="M552 392Q538 410 526 428Q518 444 523 451Q536 470 533 487Q528 506 510 514Q470 522 420 508Q350 488 300 455Q280 440 272 410Q262 340 254 292Q252 278 262 276Q270 280 276 296Q296 318 316 318Q328 300 336 300Q344 330 352 360Q360 378 372 384" fill="#EEF4F3"/>' +
    '<path d="M360 352C420 360 480 368 545 372" stroke-dasharray="3 5"/>' +
    '</g><g fill="#FFFDF6" stroke="#9FB7B3" stroke-width="1.5">' +
    [380, 410, 440, 468, 492, 514, 536].map(function (x, i) { var w = [28, 26, 24, 18, 18, 16, 15][i]; return '<rect x="' + (x - w / 2) + '" y="' + (378 - (i > 4 ? 6 : 0)) + '" width="' + w + '" height="' + (i > 4 ? 26 : 20) + '" rx="4"/>'; }).join('') +
    [372, 402, 432, 460, 484, 504, 522].map(function (x, i) { var w = [30, 27, 24, 18, 17, 14, 13][i]; return '<rect x="' + (x - w / 2) + '" y="400" width="' + w + '" height="' + (i > 4 ? 24 : 20) + '" rx="4"/>'; }).join('') + '</g>';
  var svgNokta = function (svg, e) { var p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  var SF = { i: 0, n: {}, bitti: false };
  var AG = { kip: 'oyun', kayma: 0, n: 0, d: 0, soru: 0 };
  var orto = function () {
    var h = '<div class="seg" role="group" aria-label="Ortodonti" style="margin-bottom:12px"><button type="button" class="chip" data-ok2="sefalo" aria-pressed="' + (ortoKip === 'sefalo') + '">Sefalometri</button><button type="button" class="chip" data-ok2="angle" aria-pressed="' + (ortoKip === 'angle') + '">Angle sınıflaması</button></div><div data-orto></div>';
    el.querySelector('[data-bc]').innerHTML = h;
    if (ortoKip === 'sefalo') sefaloCiz(); else angleCiz();
  };
  var sefaloCiz = function () {
    var kap = $('[data-orto]'), P = SEFALO, cur = P[SF.i];
    kap.innerHTML = '<div class="bc-g"><div class="bc-2b"><svg viewBox="0 0 720 560" role="img" aria-label="Lateral sefalogram şeması" data-sf style="cursor:crosshair"><rect width="720" height="560" fill="#F7FBFB"/>' + KAFA + '<g data-sfcz></g></svg></div><div class="card bc-p">' +
      (SF.bitti ? '<p class="k">Steiner analizi</p><h3>Sonuç</h3><div data-sfol></div><div class="bc-dug"><button type="button" class="btn s" data-sf-yeni>Yeniden yerleştir</button></div>'
        : '<p class="k">Lateral sefalogram · nokta ' + (SF.i + 1) + '/' + P.length + '</p><h3>' + X(cur.id) + ' · ' + X(cur.ad) + '</h3><p class="sub">' + X(cur.d) + ' Şemada bu noktaya tıkla.</p><ul class="bc-karne">' + P.map(function (p, j) { var n = SF.n[p.id]; return '<li class="' + (n ? 'tamam' : '') + '"><i>' + (n ? '✓' : j + 1) + '</i><span>' + X(p.id + ' · ' + p.ad) + '</span>' + (n ? '<b>' + Math.round(Math.hypot(n.x - p.x, n.y - p.y) / 3) + ' mm</b>' : '') + '</li>'; }).join('') + '</ul>') + '</div></div>';
    var g = $('[data-sfcz]'), s = '';
    Object.keys(SF.n).forEach(function (k) { var p = SF.n[k]; s += '<circle cx="' + p.x + '" cy="' + p.y + '" r="6" fill="#7A4FA8" stroke="#fff" stroke-width="2"/><text x="' + (p.x + 9) + '" y="' + (p.y - 8) + '" font-size="13" font-weight="800" fill="#7A4FA8" font-family="JetBrains Mono,monospace">' + k + '</text>'; });
    if (SF.bitti) {
      var n = SF.n, ln = function (a, b, r) { return '<path d="M' + n[a].x + ' ' + n[a].y + 'L' + n[b].x + ' ' + n[b].y + '" stroke="' + r + '" stroke-width="2.5"/>'; };
      s = ln('S', 'N', '#0D1838') + ln('N', 'A', '#C9483B') + ln('N', 'B', '#1FA595') + ln('Po', 'Or', '#B9821F') + ln('Go', 'Me', '#B9821F') + s;
      SEFALO.forEach(function (p) { s += '<circle cx="' + p.x + '" cy="' + p.y + '" r="9" fill="none" stroke="#2E8E5B" stroke-width="2" stroke-dasharray="3 3"/>'; });
      var o = sefaloOlc(SF.n), t = {}; SEFALO.forEach(function (p) { t[p.id] = p; }); var gt = sefaloOlc(t);
      var sap = SEFALO.reduce(function (a, p) { return a + Math.hypot(SF.n[p.id].x - p.x, SF.n[p.id].y - p.y); }, 0) / SEFALO.length;
      var pu = Math.round(Math.max(0, 100 - Math.max(0, sap - 8) * 3));
      var sat = function (k) { var nn = NORM[k]; return '<li class="tamam"><i>°</i><span><b>' + k + '</b> ' + o[k].toFixed(1).replace('.', ',') + '° <small style="color:var(--muted)">(norm ' + nn[0] + '±' + nn[1] + '°, şemadaki doğru ' + gt[k].toFixed(1).replace('.', ',') + '°)</small></span></li>'; };
      $('[data-sfol]').innerHTML = '<ul class="bc-karne">' + sat('SNA') + sat('SNB') + sat('ANB') + '</ul><p class="sub" style="margin-top:8px">Senin noktalarınla iskeletsel sınıf: <b>Sınıf ' + o.iskelet + '</b>. ANB 0–4° Sınıf I, 4°\'nin üstü Sınıf II (alt çene geride ya da üst çene önde), 0°\'nin altı Sınıf III kabul edilir. Frankfort düzlemi (Po–Or) ve mandibular düzlem (Go–Me) turuncu. Ortalama sapma ≈ ' + Math.round(sap / 3) + ' mm · puan ' + pu + '.</p>';
      if (!SF.kayit) { SF.kayit = 1; C.kaydet('beceri', 'sefalo', pu); C.toast(pu >= 70 ? 'İsabetli noktalar · ' + pu : 'Yeşil kesikli halkalar doğru konumlar · ' + pu); }
    }
    g.innerHTML = s;
    $('[data-sf]').addEventListener('click', function (e) { if (SF.bitti) return; var p = svgNokta(this, e); SF.n[SEFALO[SF.i].id] = { x: p.x, y: p.y }; SF.i++; if (SF.i >= SEFALO.length) SF.bitti = true; sefaloCiz(); });
  };
  var molarUst = function (x, y, renk) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-42 -40V-8Q-40 6-30 10Q-22 16-12 8Q0 14 12 8Q24 16 34 8Q44 2 42 -8V-40Z" fill="#FFFDF6" stroke="#9FB7B3" stroke-width="2.5"/><path d="M-36 -40L-40 -110M0 -40L-4 -105M34 -40L40 -100" stroke="#E6D6B0" stroke-width="16" stroke-linecap="round"/><circle cx="-21" cy="11" r="5" fill="' + renk + '"/></g>'; };
  var molarAlt = function (x, y, renk) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-48 40V8Q-44 -6-34 -8Q-26 -14-16 -8Q-8 -14 0 -8Q10 -14 18 -8Q30 -14 40 -8Q48 -2 48 8V40Z" fill="#FFFDF6" stroke="#9FB7B3" stroke-width="2.5"/><path d="M-34 40L-38 120M30 40L36 115" stroke="#E6D6B0" stroke-width="18" stroke-linecap="round"/><path d="M-8 -10V18" stroke="' + renk + '" stroke-width="3" stroke-dasharray="4 3"/></g>'; };
  var premolar = function (x, y, ust) { return '<g transform="translate(' + x + ' ' + y + ')' + (ust ? ' scale(1 -1)' : '') + '"><path d="M-17 40V6Q-14 -8 0 -12Q14 -8 17 6V40Z" fill="#FFFDF6" stroke="#9FB7B3" stroke-width="2"/><path d="M0 40V110" stroke="#E6D6B0" stroke-width="14" stroke-linecap="round"/></g>'; };
  var kanin = function (x, y, ust) { return '<g transform="translate(' + x + ' ' + y + ')' + (ust ? ' scale(1 -1)' : '') + '"><path d="M-16 40V4L0 -18L16 4V40Z" fill="#FFFDF6" stroke="#9FB7B3" stroke-width="2"/><path d="M0 40V130" stroke="#E6D6B0" stroke-width="14" stroke-linecap="round"/></g>'; };
  var angleSahne = function (k) {
    var dx = k * 42;
    return '<svg viewBox="0 0 720 420" role="img" aria-label="Molar ilişkisi, yandan bukkal görünüm"><rect width="720" height="420" fill="#F7FBFB"/><rect y="0" width="720" height="120" fill="#F1E4D2"/><rect y="300" width="720" height="120" fill="#F1E4D2"/>' +
      '<text x="20" y="200" font-size="13" font-weight="700" fill="#66748F" font-family="JetBrains Mono,monospace">◂ ön (mezial)</text><text x="700" y="200" text-anchor="end" font-size="13" font-weight="700" fill="#66748F" font-family="JetBrains Mono,monospace">arka (distal) ▸</text>' +
      kanin(170, 160, true) + premolar(228, 165, true) + premolar(274, 165, true) + molarUst(345, 200, '#C9483B') + molarUst(440, 200, '#9FB7B3') +
      '<g style="transition:transform .35s" transform="translate(' + dx + ' 0)">' + kanin(190, 245, false) + premolar(246, 245, false) + premolar(292, 245, false) + molarAlt(362, 222, '#1FA595') + molarAlt(464, 222, '#9FB7B3') + '</g>' +
      '<text x="300" y="60" font-size="13" fill="#C9483B" font-weight="700" font-family="Instrument Sans">● üst 6\'nın meziobukkal tüberkülü</text><text x="300" y="380" font-size="13" fill="#1FA595" font-weight="700" font-family="Instrument Sans">┆ alt 6\'nın bukkal oluğu</text></svg>';
  };
  var angleYeni = function () { var L = [-1, -0.8, -0.6, 0, 0.1, -0.1, 0.6, 0.8, 1]; AG.soru = L[Math.floor(Math.random() * L.length)]; };
  var angleCiz = function () {
    var kap = $('[data-orto]');
    var sag = AG.kip === 'dene' ? '<p class="k">Kendin dene</p><h3>Alt çeneyi kaydır</h3><label class="bc-sl"><span>distal</span><input type="range" min="-1.2" max="1.2" step="0.05" value="' + AG.kayma + '" data-ag-k><span>mezial</span></label><div class="bc-rap" data-ag-o></div>'
      : AG.n >= 6 ? '<p class="k">Sonuç</p><h3>' + AG.d + '/6</h3><p class="sub">Angle sınıflaması üst 1. moların meziobukkal tüberkülü ile alt 1. moların bukkal oluğu arasındaki ilişkiye dayanır.</p><div class="bc-dug"><button type="button" class="btn s" data-ag-yeni>Yeniden</button></div>'
        : '<p class="k">Soru ' + (AG.n + 1) + '/6</p><h3>Bu molar ilişkisi hangi Angle sınıfı?</h3><div class="bc-sec">' + ANGLE.map(function (a) { return '<button type="button" data-ag-c="' + a.id + '">' + X(a.ad) + '</button>'; }).join('') + '</div><div class="bc-rap" data-ag-g></div>';
    kap.innerHTML = '<div class="seg" role="group" aria-label="Kip" style="margin-bottom:10px"><button type="button" class="chip" data-agk="oyun" aria-pressed="' + (AG.kip === 'oyun') + '">Sınıfı bul (6 soru)</button><button type="button" class="chip" data-agk="dene" aria-pressed="' + (AG.kip === 'dene') + '">Kendin kaydır</button></div>' +
      '<div class="bc-g"><div class="bc-2b" data-ag-s>' + angleSahne(AG.kip === 'dene' ? AG.kayma : AG.soru) + '</div><div class="card bc-p">' + sag + '</div></div>';
    if (AG.kip === 'dene') agOzet();
  };
  var agOzet = function () { var a = ANGLE.filter(function (x) { return x.id === angleSinif(AG.kayma); })[0], o = $('[data-ag-o]'); if (o) o.innerHTML = '<b>' + X(a.ad) + '.</b> ' + X(a.d); };

  /* ------------------------------------------------------------ çatı */
  var BOYA = { okluzyon: okluzyon, curuk: curuk, anestezi: anestezi, detartraj: detartraj, orto: orto };
  var boya = function () {
    sahneYok();
    el.querySelector('[data-bcalt]').innerHTML = ALT.map(function (a) { return '<button type="button" class="chip" data-bcs="' + a[0] + '" aria-pressed="' + (a[0] === alt) + '">' + X(a[1]) + '</button>'; }).join('');
    BOYA[alt]();
  };
  var tikla = function (e) {
    var b = e.target.closest('button, [data-gorus]'); if (!b || b.disabled) return;
    var a;
    if ((a = b.getAttribute('data-bcs'))) { alt = a; C.ls.set('beceri.alt', a); if (location.hash.indexOf('#!beceri') === 0) history.replaceState(null, '', '#!beceri/' + a); boya(); return; }
    /* oklüzyon */
    if ((a = b.getAttribute('data-ok')) && v3 && v3.hareket) { if (a === 'dur') { v3.dur(); return; } v3.hareket(a, a === 'cigne' ? function (r) { okRapor('cigne')(r); } : a === 'ac' ? function (r) { alty('<b>' + X(r.baslik) + '.</b> ' + X(r.metin)); } : okRapor(a), b.getAttribute('data-taraf')); if (a !== 'ac' && a !== 'cigne') alty('Alt çene hareket ediyor, temaslar hesaplanıyor…'); return; }
    if ((a = b.getAttribute('data-gorus')) && v3 && v3.gorus) { v3.gorus(a); return; }
    /* çürük filmi */
    if ((a = b.getAttribute('data-cf')) && v3 && v3.git) {
      if (a === 'oynat') { var on = !v3.otoMu(); v3.oto(on); b.textContent = on ? '❚❚ Duraklat' : '▶ Oynat'; }
      else if (a === 'geri') v3.git(v3.evre() - 1); else if (a === 'ileri') v3.git(v3.evre() + 1); else if (a === 'bas') { v3.git(0); v3.oto(true); var pb = $('[data-cf="oynat"]'); if (pb) pb.textContent = '❚❚ Duraklat'; }
      return;
    }
    if ((a = b.getAttribute('data-cfe')) != null && v3 && v3.git) { v3.git(+a); return; }
    /* anestezi */
    if ((a = b.getAttribute('data-ank'))) { AN.kip = a; if (a === 'gorev') { AN.g = 0; AN.sec = []; AN.dogru = 0; AN.bitti = false; } C.$$('[data-ank]', el).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); anPanel(); if (v3) { v3.sifirla(); v3.vurgula([]); } alty(a === 'kesif' ? '<b>Keşif.</b> Bir hedef noktaya dokun.' : '<b>Görev:</b> ' + X(window.DNSIN.GOREV[0].is) + ' için gereken enjeksiyon noktalarını seç.'); return; }
    if ((a = b.getAttribute('data-tk'))) { anYap(a); return; }
    if ((a = b.getAttribute('data-ts'))) { anSec(a); return; }
    if (b.hasAttribute('data-an-uygula')) { anUygula(); return; }
    if (b.hasAttribute('data-an-sonra')) { anSonra(); return; }
    if (b.hasAttribute('data-an-yeni')) { AN.g = 0; AN.sec = []; AN.dogru = 0; AN.bitti = false; anPanel(); alty('<b>Görev:</b> ' + X(window.DNSIN.GOREV[0].is) + ' için gereken enjeksiyon noktalarını seç.'); return; }
    /* detartraj */
    if ((a = b.getAttribute('data-arac'))) {
      DT.arac = a; C.$$('[data-arac]', el).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      DT.aci = v3 && v3.arac ? v3.arac(a) : (a === 'kurete' ? 75 : 10);
      var r = $('[data-aci]'); if (r) r.value = DT.aci; $('[data-aci-o]').textContent = DT.aci + '°'; $('[data-aci-ad]').textContent = a === 'kurete' ? 'Bıçak–diş açısı' : 'Uç–diş açısı';
      $('[data-su-sat]').hidden = a === 'kurete'; $('[data-rap]').innerHTML = aletBilgi(); return;
    }
    if ((a = b.getAttribute('data-dt')) && v3) { if (a === 'sifirla') { DT.bitti = false; v3.sifirla(); $('[data-rap]').innerHTML = aletBilgi(); } else { DT.oto = true; v3.oto(); } return; }
    /* ortodonti */
    if ((a = b.getAttribute('data-ok2'))) { ortoKip = a; orto(); return; }
    if (b.hasAttribute('data-sf-yeni')) { SF = { i: 0, n: {}, bitti: false }; sefaloCiz(); return; }
    if ((a = b.getAttribute('data-agk'))) { AG.kip = a; if (a === 'oyun') { AG.n = 0; AG.d = 0; angleYeni(); } angleCiz(); return; }
    if (b.hasAttribute('data-ag-yeni')) { AG.n = 0; AG.d = 0; angleYeni(); angleCiz(); return; }
    if (b.hasAttribute('data-ag-sonra')) { angleYeni(); angleCiz(); return; }
    if ((a = b.getAttribute('data-ag-c'))) {
      var dog = angleSinif(AG.soru), ok = a === dog; if (ok) AG.d++; AG.n++;
      C.$$('[data-ag-c]', el).forEach(function (x) { x.disabled = true; if (x.getAttribute('data-ag-c') === dog) x.classList.add('ok'); }); if (!ok) b.classList.add('no');
      var an = ANGLE.filter(function (x) { return x.id === dog; })[0], g = $('[data-ag-g]');
      g.innerHTML = '<b style="color:' + (ok ? '#23895A' : '#B4111E') + '">' + (ok ? 'Doğru.' : 'Yanlış.') + '</b> ' + X(an.d) + '<div class="bc-dug"><button type="button" class="btn s" data-ag-sonra>' + (AG.n >= 6 ? 'Sonuç' : 'Sonraki') + '</button></div>';
      if (AG.n >= 6) C.kaydet('beceri', 'angle', AG.d / 6 * 100);
      return;
    }
  };
  var girdi = function (e) {
    var t = e.target;
    if (t.matches('[data-katman]') && v3 && v3.katman) { v3.katman(t.getAttribute('data-katman'), t.checked); return; }
    if (t.matches('[data-aci]')) { DT.aci = +t.value; $('[data-aci-o]').textContent = DT.aci + '°'; if (v3 && v3.aci) v3.aci(DT.aci); return; }
    if (t.matches('[data-su]')) { DT.su = t.checked; if (v3 && v3.su) v3.su(DT.su); return; }
    if (t.matches('[data-ag-k]')) { AG.kayma = +t.value; var s = $('[data-ag-s]'); if (s) s.innerHTML = angleSahne(AG.kayma); agOzet(); return; }
  };

  DN.st.beceri = {
    init: function (e) {
      el = e; var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
      el.innerHTML = '<p class="k">Beceri istasyonu</p><h2 style="margin:0 0 6px">Ağızda çalış: hareket, hastalık, iğne, alet</h2><p class="sub" style="margin:0 0 14px">Gerçek ölçülerde 3B ağızda alt çeneyi oynat, çürüğün pulpaya yürüyüşünü izle, anestezi yap, diş taşı temizle; ortodontide sefalogram ve molar ilişkisini oku.</p><div class="bc-alt" role="group" aria-label="Beceri bölümleri" data-bcalt></div><div data-bc></div>';
      el.addEventListener('click', tikla);
      el.addEventListener('input', girdi); el.addEventListener('change', girdi);
      alt = C.ls.get('beceri.alt', 'okluzyon'); if (!BOYA[alt]) alt = 'okluzyon';
      angleYeni();
    },
    show: function (a) { if (a && BOYA[a]) { alt = a; boya(); } else if (!el.querySelector('[data-bcs]') || (!v3 && alt !== 'orto')) boya(); },
    hide: function () { sahneYok(); },
    seviye: function () { },
    ctx: function () {
      var ad = ALT.filter(function (x) { return x[0] === alt; })[0][1];
      return { sel: { key: 'dentis.beceri.' + alt, title: 'Beceri · ' + ad, la: 'Dentis Lab', rows: [], about: 'öğrenci Dentis Lab beceri istasyonunda: ' + ad + (alt === 'anestezi' && AN.kip === 'gorev' && window.DNSIN ? ' (görev: ' + window.DNSIN.GOREV[Math.min(AN.g, 6)].is + ')' : '') } };
    }
  };
})();
