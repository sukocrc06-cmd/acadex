/* ==========================================================================
   ACADEX FİNANS 2.0 · ekran · Şirket nakit akışı (finans/ui/ekran-nakit.js), 06.12.2026
   Sahne: 30 günlük banka bakiyesi (motorun projeksiyonu), tampon çizgisi, hafta kovaları;
   kararları değiştirdikçe çizgi canlı güncellenir (önizleme motorun saf fonksiyonuyla, puan motorda).
   ========================================================================== */
(function (W) {
  'use strict';
  var AXF = W.AXF, U = AXF.ui, P = AXF.para, X = U.X, $ = U.$, EY = AXF.ekranYardim;
  var tl = U.tl, tl0 = U.tl0, bin = function (k) { return P.bicim(Math.round(k / 100000) * 100000, { ondalik: 0, birim: false }).replace(/\.000$/, '') + 'b'; };
  var GUN0 = 'Kasım';
  var cizgi = function (s, seriler, tampon) {
    return U.grafik({ w: 600, h: 230, seri: seriler.map(function (x) { return { v: x.pr.gun.map(function (v) { return P.tl(v); }), renk: x.renk, kesik: x.kesik, alan: x.alan, nokta: x.nokta ? [[x.pr.min.gun - 1, '#C9483B']] : [] }; }), cizgiY: tampon ? [{ y: P.tl(s.tampon), renk: '#B9821F', ad: 'tampon 50.000 ₺' }] : [], x: Array.from({ length: 30 }, function (_, i) { return (i + 1) % 5 === 0 || i === 0 ? String(i + 1) : ''; }), al: '30 günlük banka bakiyesi', yfmt: function (v) { return Math.round(v / 1000) + 'b'; } });
  };
  var sahne = function (ctx, ek) {
    var s = ctx.s, Y = ctx.Y, akt = AXF.oyna.simdiki() ? AXF.oyna.simdiki().akt : 'tahmin', h = '<div class="nk-sahne"><div class="nk-bas"><b>' + X(s.sirket) + '</b><span class="mono">' + X(s.donem) + ' · açılış ' + tl0(s.bakiye) + '</span></div>';
    if (akt === 'tahmin' && !s._tamam.tahmin && !ek.sonra) {
      var at = ek.atama || {}, kova = { H1: [0, 0], H2: [0, 0], H3: [0, 0], H4: [0, 0] };
      s.alacak.forEach(function (a) { if (at[a.id]) kova[at[a.id]][0] += a.tutar; }); s.borc.forEach(function (b) { if (at[b.id]) kova[at[b.id]][1] += b.tutar; });
      h += '<div class="kovalar">' + Y.HAFTA.map(function (w) { var k = kova[w[0]]; return '<div class="kova"><b>' + w[0] + '</b><small>' + w[1] + '–' + w[2] + ' ' + GUN0 + '</small><i class="gir" style="height:' + Math.min(120, k[0] / 400000 * 60) + 'px"></i><i class="cik" style="height:' + Math.min(120, k[1] / 400000 * 60) + 'px"></i><span class="mono yesil">+' + bin(k[0]) + '</span><span class="mono kirmizi">−' + bin(k[1]) + '</span></div>'; }).join('') + '</div><p class="nk-not">Kalemleri haftalara yerleştirdikçe kovalar dolar. Günlük bakiye çizgisi kararını verdikten sonra açılır.</p>';
    } else {
      var base = Y.projeksiyon(s, {}), ser = [{ pr: base, renk: '#9FB8D3', kesik: !!s.plan || !!ek.plan }];
      var plan = ek.plan || s.plan; if (plan) ser.push({ pr: Y.projeksiyon(s, plan), renk: '#2F6FB0', alan: true, nokta: true });
      if (s.olay && (akt === 'olay' || s._tamam.olay)) { var mp = ek.mudahale ? Y.mudahaleSonuc(s, ek.mudahale).pr : s.mudahale ? Y.mudahaleSonuc(s, s.mudahale).pr : Y.projeksiyon(s, s.plan, s.olay); ser.push({ pr: mp, renk: '#C8553D', nokta: true }); }
      if (!plan) ser[0] = { pr: base, renk: '#2F6FB0', alan: true, nokta: true };
      h += cizgi(s, ser, true) + '<div class="lejant"><span><i style="background:#9FB8D3"></i>müdahalesiz</span>' + (plan ? '<span><i style="background:#2F6FB0"></i>planın</span>' : '') + (s.olay && (akt === 'olay' || s._tamam.olay) ? '<span><i style="background:#C8553D"></i>olay sonrası</span>' : '') + '</div>';
    }
    return h + '</div>';
  };
  var kpi = function (ctx, ek) {
    var s = ctx.s, Y = ctx.Y, pl = ek.plan || s.plan, pr = Y.projeksiyon(s, pl || {}), L = [['Açılış bakiyesi', tl0(s.bakiye)]];
    if (s._tamam.tahmin || ek.sonra || pl) { L.push(['En düşük bakiye', tl0(pr.min.bakiye), pr.min.bakiye < 0 ? 'kotu' : pr.min.bakiye < s.tampon ? 'uyari' : 'iyi', pr.min.gun + '. gün']); L.push(['Finansman maliyeti', tl0(pr.maliyet)]); L.push(['Tampon altı gün', String(pr.tamponAlti), pr.tamponAlti ? 'uyari' : 'iyi']); }
    else L.push(['Tahsilat', tl0(s.alacak.reduce(function (a, x) { return a + x.tutar; }, 0)), 'iyi'], ['Ödeme', tl0(s.borc.reduce(function (a, x) { return a + x.tutar; }, 0)), 'kotu']);
    return L;
  };
  var kalem = function (x, tur) { return '<div class="kalem ' + tur + '"><div><b>' + X(x.kim) + '</b><small>' + (tur === 'gir' ? 'tahsilat' : 'ödeme') + ' · ' + x.gun + ' ' + GUN0 + (x.risk === 'yuksek' ? ' · ⚠ ' + X(x.not) : '') + '</small></div><b class="mono">' + (tur === 'gir' ? '+' : '−') + tl0(x.tutar) + '</b><div class="secim kucuk" data-sec="h-' + x.id + '">' + ['H1', 'H2', 'H3', 'H4'].map(function (h) { return '<button type="button" data-v="' + h + '" aria-pressed="false">' + h + '</button>'; }).join('') + '</div></div>'; };
  var gorev = {
    tahmin: function (ctx) {
      var s = ctx.s, el = ctx.el;
      el.innerHTML = '<p class="k">Tahsilatlar</p>' + s.alacak.map(function (a) { return kalem(a, 'gir'); }).join('') + '<p class="k">Ödemeler</p>' + s.borc.map(function (b) { return kalem(b, 'cik'); }).join('') +
        '<p class="politika">' + U.ikon('bilgi', 16) + 'Haftalar: H1 1–7, H2 8–14, H3 15–21, H4 22–30 Kasım. Aynı gün önce tahsilat, sonra ödeme yapılır.</p>' +
        '<div class="iki">' + EY.alan('gun', 'En düşük bakiye hangi gün?') + EY.alan('bak', 'O günkü bakiye (₺, eksi olabilir)') + '</div><div class="dug"><button type="button" class="btn" data-gonder>Tahmini kaydet</button></div>';
      var atama = function () { var o = {}; s.alacak.concat(s.borc).forEach(function (x) { var v = EY.secilen(el, 'h-' + x.id)[0]; if (v) o[x.id] = v; }); return o; };
      el.addEventListener('change', function () { ctx.sahneYenile({ atama: atama() }); });
      $('[data-gonder]', el).addEventListener('click', function () { ctx.gonder({ atama: atama(), minGun: EY.num(EY.val(el, 'gun')), minBakiye: P.oku(EY.val(el, 'bak')) }); });
    },
    karar: function (ctx) {
      var s = ctx.s, el = ctx.el, Y = ctx.Y, A = Y.ARAC;
      var opt = function (L) { return '<option value="">— seçme —</option>' + L.map(function (x) { return '<option value="' + x.id + '">' + X(x.kim) + ' · ' + tl0(x.tutar) + ' · ' + x.gun + ' ' + GUN0 + '</option>'; }).join(''); };
      el.innerHTML = '<div class="arac"><b>' + X(A.iskonto.ad) + '</b><small>' + X(A.iskonto.ac) + '</small><select data-p="iskonto">' + opt(s.alacak) + '</select></div>' +
        '<div class="arac"><b>' + X(A.faktoring.ad) + '</b><small>' + X(A.faktoring.ac) + '</small><select data-p="faktoring">' + opt(s.alacak) + '</select></div>' +
        '<div class="arac"><b>' + X(A.vade.ad) + '</b><small>' + X(A.vade.ac) + '</small><select data-p="vade">' + opt(s.borc.filter(function (b) { return b.tur === 'tedarikci'; })) + '</select></div>' +
        '<div class="arac"><b>' + X(A.rotatif.ad) + '</b><small>' + X(A.rotatif.ac) + '</small><label class="kaydir"><input type="range" min="0" max="60000000" step="1000000" value="0" data-p="rotatif"><output class="mono" data-ro>0 ₺</output></label></div>' +
        '<div class="canli"><div><span>En düşük bakiye</span><b class="mono" data-m>—</b></div><div><span>Maliyet</span><b class="mono" data-c>—</b></div><div><span>Stres: riskli müşteri 10 gün gecikirse</span><b class="mono" data-st>—</b></div></div>' +
        '<div class="dug"><button type="button" class="btn" data-gonder>Planı onayla</button></div>';
      var plan = function () { var g = function (k) { var e = $('[data-p="' + k + '"]', el); return e.value || null; }; return { iskonto: g('iskonto'), faktoring: g('faktoring'), vade: g('vade'), rotatif: +$('[data-p="rotatif"]', el).value }; };
      var guncelle = function () { var p = plan(); if (p.iskonto && p.iskonto === p.faktoring) { U.toast('Aynı alacak hem iskonto hem faktoring olamaz.'); $('[data-p="iskonto"]', el).value = ''; p.iskonto = null; }
        var pr = Y.projeksiyon(s, p), st = Y.projeksiyon(s, p, { gecikme: 'a4', gun: 10 }); $('[data-ro]', el).textContent = tl0(p.rotatif); var m = $('[data-m]', el); m.textContent = tl0(pr.min.bakiye) + ' · ' + pr.min.gun + '. gün'; m.className = 'mono ' + (pr.min.bakiye >= s.tampon ? 'yesil' : 'kirmizi'); $('[data-c]', el).textContent = tl(pr.maliyet); var t = $('[data-st]', el); t.textContent = tl0(st.min.bakiye); t.className = 'mono ' + (st.min.bakiye >= 0 ? 'yesil' : 'kirmizi'); ctx.sahneYenile({ plan: p }); };
      el.addEventListener('input', guncelle); el.addEventListener('change', guncelle); guncelle();
      $('[data-gonder]', el).addEventListener('click', function () { ctx.gonder(plan()); });
    },
    olay: function (ctx) {
      var s = ctx.s, el = ctx.el, Y = ctx.Y, o = s.olay, ac = o.gecikme ? 'Ege Konfeksiyon 24 Kasım\'daki ' + tl0(s.alacak.filter(function (a) { return a.id === 'a4'; })[0].tutar) + ' ödemesini 10 gün geciktireceğini bildirdi.' : '18 Kasım: kesim makinesi arızalandı. Acil onarım ' + tl0(o.ariza.tutar) + '.';
      el.innerHTML = '<div class="olay-k">' + U.ikon('bilgi', 22) + '<div><b>Beklenmedik olay</b><p>' + X(ac) + '</p></div></div>' + secimHtml() + '<div data-ek></div><div class="canli"><div><span>Müdahale sonrası en düşük bakiye</span><b class="mono" data-m>—</b></div></div><div class="dug"><button type="button" class="btn" data-gonder>Müdahaleyi uygula</button></div>';
      function secimHtml() { return '<p class="k">Ne yaparsın?</p>' + EY.secim('tur', [['rotatif', 'Ek rotatif kredi kullan'], ['ertele', 'Bir ödemeyi 10 gün ertele'], ['yok', 'Hiçbir şey yapma']]); }
      var muda = function () { var t = EY.secilen(el, 'tur')[0] || 'yok', m = { tur: t }; if (t === 'rotatif') m.tutar = +($('[data-rt]', el) || { value: 0 }).value; if (t === 'ertele') m.borc = ($('[data-eb]', el) || { value: '' }).value; return m; };
      el.addEventListener('change', function (e) {
        if (e.target.closest('[data-sec="tur"]')) { var t = EY.secilen(el, 'tur')[0], k = $('[data-ek]', el); k.innerHTML = t === 'rotatif' ? '<label class="kaydir"><span>Tutar</span><input type="range" min="0" max="40000000" step="1000000" value="10000000" data-rt><output class="mono" data-rto></output></label>' : t === 'ertele' ? '<select data-eb>' + s.borc.map(function (b) { return '<option value="' + b.id + '">' + X(b.kim) + ' · ' + b.gun + ' ' + GUN0 + '</option>'; }).join('') + '</select>' : ''; }
        guncelle();
      });
      el.addEventListener('input', guncelle);
      function guncelle() { var m = muda(), r = Y.mudahaleSonuc(s, m), e = $('[data-m]', el); e.textContent = tl0(r.pr.min.bakiye); e.className = 'mono ' + (r.pr.min.bakiye >= 0 ? 'yesil' : 'kirmizi'); var o2 = $('[data-rto]', el); if (o2) o2.textContent = tl0(m.tutar || 0); ctx.sahneYenile({ mudahale: m }); }
      guncelle();
      $('[data-gonder]', el).addEventListener('click', function () { ctx.gonder(muda()); });
    },
    kayit: function (ctx) {
      var bek = ctx.Y.beklenenFis(ctx.s);
      ctx.el.innerHTML = '<p>' + X(bek.aciklama) + ': satırların tutarı ve yönü verildi, hesapları sen seç.</p><div data-fis></div>';
      U.fis($('[data-fis]', ctx.el), bek.satirlar.map(function (x) { return x.b ? { b: x.b } : { a: x.a }; }), [100, 102, 120, 300, 320, 360, 391, 600, 611, 770, 780], function (sat) { ctx.gonder({ satirlar: sat }); });
    },
    sunum: function (ctx) {
      var s = ctx.s, el = ctx.el, Y = ctx.Y, eb = Y.enIyiPlan(s), A = [['Müdahalesiz', {}], ['Senin planın', s.plan], ['En ucuz güvenli plan', eb ? eb.plan : {}]];
      el.innerHTML = '<table class="tab kars"><tr><th></th>' + A.map(function (a) { return '<th>' + X(a[0]) + '</th>'; }).join('') + '</tr>' +
        [['En düşük bakiye', function (pr) { return tl0(pr.min.bakiye); }], ['Tampon altı gün', function (pr) { return pr.tamponAlti; }], ['Maliyet', function (pr) { return tl0(pr.maliyet); }]].map(function (r) { return '<tr><td>' + r[0] + '</td>' + A.map(function (a) { return '<td class="mono">' + r[1](Y.projeksiyon(s, a[1])) + '</td>'; }).join('') + '</tr>'; }).join('') +
        '<tr><td>Stres testi</td>' + A.map(function (a) { var v = Y.projeksiyon(s, a[1], { gecikme: 'a4', gun: 10 }).min.bakiye; return '<td class="mono ' + (v >= 0 ? 'yesil' : 'kirmizi') + '">' + tl0(v) + '</td>'; }).join('') + '</tr></table>' +
        '<p class="k">CFO\'ya sunacağın gerekçeler · doğru olanları seç</p>' + EY.secim('g', Object.keys(Y.GEREKCE).map(function (k) { return [k, Y.GEREKCE[k]]; }), true) + '<div class="dug"><button type="button" class="btn" data-gonder>Sunumu yap</button></div>';
      $('[data-gonder]', el).addEventListener('click', function () { ctx.gonder({ gerekce: EY.secilen(el, 'g') }); });
    }
  };
  AXF.ekran['nakit-akisi'] = { sahne: sahne, kpi: kpi, gorev: gorev,
    ipucu: { tahmin: 'Bakiyeyi gün gün yürüt: açılış + o güne kadarki tahsilatlar − ödemeler. En dip, büyük ödemelerin tahsilattan önce geldiği gündür.', karar: 'Önce ucuz zamanlama araçları (iskonto, vade), sonra kredi. Riskli müşterinin tahsilatına güvenme: stres testini yeşile çevir.', olay: 'Maaş, SGK ve vergi ertelenmez. Açığı ya kredi ya tedarikçiyle konuşarak kapatırsın.', kayit: 'Faktoringde alacak (120) kapanır, banka (102) artar, masraf finansman gideridir (780).', sunum: 'Gerekçe tabloyla tutarlı olmalı: tampon, maliyet, risk ve yasal ödemeler.' },
    sorular: { tahmin: ['Nakit akışı tahmini neden haftalık yapılır?'], karar: ['Faktoring ile iskonto farkı ne?', 'Tampon nakit neden tutulur?'], olay: ['Hangi ödemeler ertelenemez?'], kayit: ['Faktoring masrafı neden 780?'], sunum: ['CFO neye bakar?'] },
    satirlar: function (ctx) { return [['Açılış', tl0(ctx.s.bakiye)], ['Dönem', ctx.s.donem]]; } };
})(window);
