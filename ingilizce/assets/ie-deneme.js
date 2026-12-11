/* ==========================================================================
   ACADINGO · IELTS · tam deneme sınavı (assets/ie-deneme.js), 12.12.2026
   #deneme          giriş (sınav günü çizelgesi, içerik seçimi) ya da süren denemenin durumu
   #deneme/yazma    Writing: Task 1 + Task 2 tek ekranda, ortak 60 dk
   Akış L → R → W → S: Listening ve Reading kendi sınav ekranlarında çözülür; ie-reading.js
   bitir() → IE.deneme.bolumBitti() bandı kaydedip buraya döndürür. Speaking odası (tam kip)
   raporunda IE.deneme.speakingBitti(). Sonunda karne: dört band + genel band (IE.genelBand).
   Writing bandı: yapay zekâ varsa (Task 1 + 2 × Task 2) / 3; yoksa yapı ölçütlerinden KABA
   yerel tahmin (öyle yazılır). Durum: ACX.ls 'ielts' → deneme (süren), denemeler (geçmiş).
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, IE = W.IE; if (!IE) return;
  var esc = IE.esc, A = W.ACX || {};
  var ADIM = [['L', 'Listening', 'listening', 'var(--listening)', '~30 dk'], ['R', 'Reading', 'reading', 'var(--reading)', '60 dk'], ['W', 'Writing', 'yazma', 'var(--writing)', '60 dk'], ['S', 'Speaking', 'speaking', 'var(--speaking)', '11–14 dk']];
  var SIRA = ['L', 'R', 'W', 'S', 'bitti'];

  function rastgele(a) { return a[Math.floor(Math.random() * a.length)]; }
  function secIcerik(b) {
    var L = IE.bolum(b), kd = IE.durum()[b] || {};
    var yeni = L.filter(function (r) { return !(kd[r.id] && kd[r.id].gecmis && kd[r.id].gecmis.length); });
    return (yeni[0] || rastgele(L) || {}).id || null;
  }
  function aktif() { var s = IE.durum(); return s.deneme && s.deneme.aktif ? s.deneme : null; }

  /* ---------- kancalar ---------- */
  function bolumBitti(bolum, id, sn) {
    var s = IE.durum(), d = s.deneme; if (!d || !d.aktif) return false;
    var k = bolum === 'listening' ? 'L' : bolum === 'reading' ? 'R' : null;
    if (!k || d.adim !== k || !d[k] || d[k].id !== id) return false;
    d[k].band = sn.band; d[k].dogru = sn.dogru; d[k].t = Date.now();
    d.adim = SIRA[SIRA.indexOf(k) + 1]; IE.durumYaz(s);
    IE.soyle(ADIM.filter(function (a) { return a[0] === k; })[0][1] + ' bitti: band ' + IE.bandYaz(sn.band) + '. Sıradaki bölüme geç.', 4500);
    IE.git('deneme'); return true;
  }
  function speakingBitti(band, kip) {
    var s = IE.durum(), d = s.deneme; if (!d || !d.aktif || d.adim !== 'S' || kip !== 'tam') return false;
    d.S = { band: band, t: Date.now() }; d.adim = 'bitti'; bitir(s); return true;
  }
  function bitir(s) {
    var d = s.deneme; d.aktif = false; d.bitis = Date.now();
    var b = [d.L && d.L.band, d.R && d.R.band, d.W && d.W.band, d.S && d.S.band];
    d.genel = b.every(function (x) { return x != null; }) ? IE.genelBand(b).band : null;
    s.denemeler = (s.denemeler || []).concat([{ t: d.bitis, L: b[0], R: b[1], W: b[2], S: b[3], genel: d.genel, wYerel: !!(d.W && d.W.yerel) }]).slice(-20);
    IE.durumYaz(s);
  }

  /* ---------- sayfa ---------- */
  IE.sayfa.deneme = function (kok, p) {
    if (p[0] === 'yazma') return yazma(kok);
    var s = IE.durum(), d = s.deneme;
    if (d && d.adim === 'bitti') return karne(kok, d, s);
    if (d && d.aktif) return durum(kok, d);
    giris(kok, s);
  };

  function giris(kok, s) {
    var gec = s.denemeler || [];
    kok.innerHTML =
      '<section class="it-bas"><div class="wrap"><a class="ie-geri" href="#yol">← yolculuk</a>' +
        '<h1 class="disp" data-gir="yukari">Tam <span class="alt">deneme</span></h1>' +
        '<p class="giris" data-gir="yukari" style="--d:.08s">Sınav günü baştan sona: Listening, Reading, Writing art arda, sonra Speaking. Bölümler arasında ara verebilirsin; deneme kaldığın yerden sürer. Sonunda dört bölümün bandı ve genel band.</p></div></section>' +
      '<section class="bolum"><div class="wrap"><div class="kagit it-kutu dn-giris" data-gir="yukari">' +
        '<div class="dn-serit">' + ADIM.map(function (a, i) { return '<div class="dn-a" style="--t:' + a[3] + ';--i:' + i + '"><b>' + a[1] + '</b><small>' + a[4] + '</small></div>'; }).join('') + '</div>' +
        '<ul class="dn-kural"><li>Listening kaydı bir kez çalar; Reading 60 dakika.</li><li>Writing\'de iki görev aynı ekranda, toplam 60 dakika: Task 1\'e ~20, Task 2\'ye ~40 dakika ayır.</li><li>Speaking odası mikrofon ister; istersen sonra yaparsın, deneme seni bekler.</li><li>Daha önce çözmediğin denemeler seçilir.</li></ul>' +
        '<div class="dugmeler"><button class="btn ana" data-dn-bas>Tam denemeyi başlat</button></div></div></div></section>' +
      (gec.length ? '<section class="bolum"><div class="wrap"><span class="etiket">geçmiş denemeler</span><div class="dn-gecmis">' + gec.slice().reverse().map(function (g) {
        return '<div class="kagit dn-g"><small class="mono">' + new Date(g.t).toLocaleDateString('tr-TR') + '</small><b>' + IE.bandYaz(g.genel) + '</b><span>L ' + IE.bandYaz(g.L) + ' · R ' + IE.bandYaz(g.R) + ' · W ' + IE.bandYaz(g.W) + (g.wYerel ? '*' : '') + ' · S ' + IE.bandYaz(g.S) + '</span></div>';
      }).join('') + '</div><p class="it-not">* Writing bandı yapay zekâ kapalıyken yerel yapı ölçütlerinden kaba tahmin.</p></div></section>' : '');
    IE.el('[data-dn-bas]', kok).onclick = function () {
      var t1 = IE.bolum('task1'), t2 = IE.bolum('task2');
      var L = secIcerik('listening'), R = secIcerik('reading');
      if (!L || !R || !t1.length || !t2.length) { IE.soyle('Deneme için içerik eksik.', 4000); return; }
      var s2 = IE.durum();
      s2.deneme = { aktif: true, bas: Date.now(), adim: 'L', L: { id: L }, R: { id: R }, W: { t1: rastgele(t1).id, t2: rastgele(t2).id }, S: null };
      delete s2.taslak[L]; delete s2.taslak[R]; IE.durumYaz(s2);
      durum(kok, s2.deneme);
    };
  }

  function hedefYol(d, k) { return k === 'L' ? 'listening/sinav/' + d.L.id : k === 'R' ? 'reading/sinav/' + d.R.id : k === 'W' ? 'deneme/yazma' : 'speaking/oda/tam'; }
  function durum(kok, d) {
    var simdi = d.adim;
    kok.innerHTML =
      '<section class="it-bas"><div class="wrap"><a class="ie-geri" href="#yol">← yolculuk</a><h1 class="disp">Tam deneme <span class="alt">sürüyor</span></h1>' +
        '<p class="giris">' + new Date(d.bas).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' }) + ' tarihinde başladın.</p></div></section>' +
      '<section class="bolum"><div class="wrap"><div class="dn-yol">' + ADIM.map(function (a, i) {
        var x = d[a[0]], bitti = SIRA.indexOf(simdi) > i, on = simdi === a[0];
        return '<div class="kagit dn-k' + (bitti ? ' bitti' : on ? ' on' : '') + '" style="--t:' + a[3] + ';--i:' + i + '"><span class="mono">' + (i + 1) + '/4 · ' + a[4] + '</span><b>' + a[1] + '</b>' +
          (bitti ? '<span class="dn-band">' + (x && x.band != null ? IE.bandYaz(x.band) : 'atlandı') + '</span>' : on ? '<a class="btn ana" href="#' + hedefYol(d, a[0]) + '">' + (a[0] === 'S' ? 'Speaking odasına gir' : 'Başla') + ' →</a>' + (a[0] === 'S' ? '<button class="dn-atla" data-dn-atla>Speaking\'i atla, karneyi gör</button>' : '') : '<span class="dn-bek">sırada</span>') + '</div>';
      }).join('') + '</div><div class="dugmeler dn-alt"><button class="ir-sil" data-dn-birak>denemeyi bırak</button></div></div></section>';
    var at = IE.el('[data-dn-atla]', kok); if (at) at.onclick = function () { var s = IE.durum(); s.deneme.S = { band: null }; s.deneme.adim = 'bitti'; bitir(s); IE.git('deneme'); };
    IE.el('[data-dn-birak]', kok).onclick = function () { var s = IE.durum(); delete s.deneme; IE.durumYaz(s); IE.git('deneme'); };
  }

  /* ---------- Writing: iki görev, ortak 60 dk ---------- */
  function yazma(kok) {
    var s = IE.durum(), d = s.deneme;
    if (!d || !d.aktif || d.adim !== 'W') { IE.git('deneme'); return; }
    var r1 = IE.bul(d.W.t1), r2 = IE.bul(d.W.t2); if (!r1 || !r2) { IE.git('deneme'); return; }
    d.W.bitis = d.W.bitis || Date.now() + 60 * 60e3; d.W.y1 = d.W.y1 || ''; d.W.y2 = d.W.y2 || ''; IE.durumYaz(s);
    D.body.classList.add('ie-sinav');
    kok.innerHTML = '<div class="ir-sinav dn-yazma" data-b="writing"><div class="ir-ust"><div class="ir-ust-g"><a class="ir-cik" href="#deneme" title="Çık (yazdıkların saklanır)">✕</a><b class="ir-ad">IELTS Writing · tam deneme</b>' +
      '<div class="ir-sekmeler" role="tablist"><button role="tab" data-dn-t="1" aria-selected="true">Task 1<small data-dn-k1>0 kelime</small></button><button role="tab" data-dn-t="2" aria-selected="false">Task 2<small data-dn-k2>0 kelime</small></button></div>' +
      '<span class="ir-saat mono" data-dn-saat>60:00</span><button class="btn ana ir-bitir" data-dn-teslim>Teslim et</button></div></div>' +
      '<div class="dn-yg" data-dn-yg="1"><div class="dn-sol"><div class="kagit dn-soru"><span class="etiket">Task 1 · ~20 dk · en az 150 kelime</span><p>' + esc(r1.veri.soru) + '</p><div data-dn-graf></div></div></div><div class="dn-sag"><textarea data-dn-y="1" spellcheck="false" placeholder="The chart illustrates …">' + esc(d.W.y1) + '</textarea></div></div>' +
      '<div class="dn-yg" data-dn-yg="2" hidden><div class="dn-sol"><div class="kagit dn-soru"><span class="etiket">Task 2 · ~40 dk · en az 250 kelime</span><p>' + esc(r2.veri.soru) + '</p><small>Give reasons for your answer and include any relevant examples from your own knowledge or experience.</small></div></div><div class="dn-sag"><textarea data-dn-y="2" spellcheck="false" placeholder="It is often argued that …">' + esc(d.W.y2) + '</textarea></div></div>' +
      '<dialog class="ir-onay kagit" data-dn-onay><p></p><div class="dugmeler"><button class="btn" data-dn-iptal>Geri dön</button><button class="btn ana" data-dn-evet>Teslim et</button></div></dialog></div>';
    if (IE.grafik) IE.grafik.ciz(IE.el('[data-dn-graf]', kok), r1.veri);
    function say() { IE.el('[data-dn-k1]', kok).textContent = IE.kelimeSay(d.W.y1) + ' kelime'; IE.el('[data-dn-k2]', kok).textContent = IE.kelimeSay(d.W.y2) + ' kelime'; }
    var kayit = null;
    IE.els('[data-dn-y]', kok).forEach(function (ta) { ta.oninput = function () { d.W['y' + ta.getAttribute('data-dn-y')] = ta.value; say(); clearTimeout(kayit); kayit = setTimeout(yaziSakla, 600); }; });
    IE.els('[data-dn-t]', kok).forEach(function (b) { b.onclick = function () { var n = b.getAttribute('data-dn-t'); IE.els('[data-dn-t]', kok).forEach(function (x) { x.setAttribute('aria-selected', x === b ? 'true' : 'false'); }); IE.els('[data-dn-yg]', kok).forEach(function (x) { x.hidden = x.getAttribute('data-dn-yg') !== n; }); }; });
    say();
    var saat = setInterval(function () {
      var el = IE.el('[data-dn-saat]', kok); if (!el) { clearInterval(saat); return; }
      var kal = (d.W.bitis - Date.now()) / 1000; el.textContent = IE.sure(kal); el.classList.toggle('az', kal < 300);
      if (kal <= 0) { clearInterval(saat); teslim(true); }
    }, 1000);
    /* yalnız metinleri sakla (teslimden sonra gelen geç kayıt bandı ezmesin) */
    function yaziSakla() { var s2 = IE.durum(); if (s2.deneme && s2.deneme.aktif && s2.deneme.adim === 'W' && s2.deneme.W) { s2.deneme.W.y1 = d.W.y1; s2.deneme.W.y2 = d.W.y2; IE.durumYaz(s2); } }
    IE.ayril = function () { clearInterval(saat); clearTimeout(kayit); D.body.classList.remove('ie-sinav'); yaziSakla(); };
    IE.el('[data-dn-teslim]', kok).onclick = function () {
      var dlg = IE.el('[data-dn-onay]', kok), k1 = IE.kelimeSay(d.W.y1), k2 = IE.kelimeSay(d.W.y2);
      dlg.querySelector('p').innerHTML = 'Task 1: <b>' + k1 + '</b> kelime' + (k1 < 150 ? ' (150\'nin altı)' : '') + ' · Task 2: <b>' + k2 + '</b> kelime' + (k2 < 250 ? ' (250\'nin altı)' : '') + '. Teslim edince değiştiremezsin.';
      if (dlg.showModal) dlg.showModal();
      dlg.querySelector('[data-dn-iptal]').onclick = function () { dlg.close(); };
      dlg.querySelector('[data-dn-evet]').onclick = function () { dlg.close(); teslim(false); };
    };
    async function teslim(zaman) {
      clearInterval(saat); clearTimeout(kayit); yaziSakla();
      var b = IE.el('[data-dn-teslim]', kok); if (b) { b.disabled = true; b.textContent = 'okunuyor…'; }
      var sonuc = await yazmaBand(r1.veri, d.W.y1, r2.veri, d.W.y2);
      var s2 = IE.durum(); s2.deneme.W = Object.assign({}, d.W, { band: sonuc.band, b1: sonuc.b1, b2: sonuc.b2, yerel: sonuc.yerel, zaman: zaman, t: Date.now() }); s2.deneme.adim = 'S'; IE.durumYaz(s2);
      D.body.classList.remove('ie-sinav');
      IE.soyle('Writing teslim edildi: band ' + IE.bandYaz(sonuc.band) + (sonuc.yerel ? ' (kaba yerel tahmin)' : '') + '.', 5000);
      IE.git('deneme');
    }
  }

  /* Writing bandı: yapay zekâ → her görevin dört ölçütü; yoksa yapı ölçütlerinden kaba tahmin */
  function yerelBand(kontrol, kelime, enaz) {
    var oran = kontrol.filter(function (x) { return x.ok; }).length / kontrol.length;
    var b = 3 + oran * 4 - (kelime < enaz ? Math.min(2.5, (enaz - kelime) / enaz * 3.5) : 0);
    return Math.max(1, Math.min(7, Math.round(b * 2) / 2));
  }
  async function gorevBand(v, metin, tur) {
    if (IE.kelimeSay(metin) < 20) return { band: IE.kelimeSay(metin) ? 2 : 0, yerel: true };
    var yz = A.yz ? await A.yz('kompozisyon', { gorev: v.soru, tur: tur, sev: 'C1', metin: metin.slice(0, 5000) }, 25000) : null;
    if (yz && yz.band) { var k = ['tr', 'cc', 'lr', 'gra'].map(function (x) { var y = +yz.band[x]; return y >= 1 && y <= 9 ? Math.round(y * 2) / 2 : null; }); if (k.every(function (x) { return x != null; })) return { band: IE.genelBand(k).band, yerel: false }; }
    var kontrol = tur === 'task1' ? IE.task1.denetle(metin, v) : IE.task2.denetle(metin, v);
    return { band: yerelBand(kontrol, IE.kelimeSay(metin), tur === 'task1' ? 150 : 250), yerel: true };
  }
  async function yazmaBand(v1, y1, v2, y2) {
    var a = await gorevBand(v1, y1, 'task1'), b = await gorevBand(v2, y2, 'task2');
    return { band: Math.round((a.band + 2 * b.band) / 3 * 2) / 2, b1: a.band, b2: b.band, yerel: a.yerel || b.yerel };
  }

  /* ---------- karne ---------- */
  function karne(kok, d, s) {
    var hedef = W.ACX && W.ACX.ls.al('sinavHedef', null), hb = hedef && hedef.s === 'ielts' ? +hedef.h : null;
    var b = ADIM.map(function (a) { return d[a[0]] && d[a[0]].band != null ? d[a[0]].band : null; });
    var en = ADIM.map(function (a, i) { return [a, b[i]]; }).filter(function (x) { return x[1] != null; }).sort(function (x, y) { return x[1] - y[1]; })[0];
    kok.innerHTML =
      '<section class="ir-sonuc dn-karne"><div class="wrap"><a class="ie-geri" href="#yol">← yolculuk</a>' +
        '<div class="kagit dn-kk" data-gir="dus" style="--r:-.6deg"><span class="etiket">IELTS Academic · Acadex tam deneme karnesi</span>' +
          '<div class="dn-kg"><div class="dn-genel"><small>genel band</small><b data-dn-genel>' + (d.genel != null ? '0.0' : '—') + '</b>' + (d.genel == null ? '<span>Speaking yapılmadan genel band hesaplanmaz.</span>' : hb != null ? '<span>hedefin ' + hb.toFixed(1) + (d.genel >= hb ? ' · tuttu 🎯' : ' · ' + (hb - d.genel).toFixed(1) + ' eksik') + '</span>' : '') + '</div>' +
          '<div class="dn-dort">' + ADIM.map(function (a, i) { return '<div class="dn-b" style="--t:' + a[3] + ';--v:' + ((b[i] || 0) / 9).toFixed(3) + ';--i:' + i + '"><small>' + a[1] + '</small><b>' + IE.bandYaz(b[i]) + '</b><i></i></div>'; }).join('') + '</div></div>' +
          '<p class="ka-not">' + (d.W && d.W.yerel ? 'Writing bandı yapay zekâ kapalıyken yapı ölçütlerinden kaba tahmin. ' : '') + 'Listening ve Reading bandları yaklaşık tablodan; Speaking ve Writing tahmini. Resmî IELTS sonucu değildir.' + (en ? ' En zayıf bölüm: <b>' + en[0][1] + '</b>.' : '') + '</p>' +
          '<div class="dugmeler"><a class="btn ana" href="#karne">Karneye ve çalışma planına git</a><button class="btn" data-dn-yeni>Yeni tam deneme</button>' +
            (d.L && d.L.id ? '<a class="btn" href="#listening/incele/' + d.L.id + '">Listening incele</a>' : '') + (d.R && d.R.id ? '<a class="btn" href="#reading/incele/' + d.R.id + '">Reading incele</a>' : '') + '</div></div>' +
      '</div></section>';
    if (d.genel != null) { IE.say(IE.el('[data-dn-genel]', kok), d.genel, 1400, 1); if (A.sevin && d.genel >= (hb || 6.5)) setTimeout(A.sevin, 900); }
    IE.el('[data-dn-yeni]', kok).onclick = function () { var s2 = IE.durum(); delete s2.deneme; IE.durumYaz(s2); IE.git('deneme'); };
  }

  IE.deneme = { bolumBitti: bolumBitti, speakingBitti: speakingBitti, aktif: aktif, yerelBand: yerelBand, yazmaBand: yazmaBand, secIcerik: secIcerik, bitir: bitir };
})();
