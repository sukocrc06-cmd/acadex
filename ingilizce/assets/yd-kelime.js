/* ==========================================================================
   ACADINGO · YDS · kelime stüdyosu + dil bilgisi haritası (assets/yd-kelime.js), 16.12.2026 · kelime hazinesi 21.12.2026
   Seviyeler (sekme): temel · akademik (çekirdek) · ileri · uzman · phrasal. Her seviye bir ya da birkaç yds_icerik
   satırıdır (bolum 'kelime'; kelime-1 = ilk 8 deste + 30 phrasal, kelime-<seviye> = partilerle büyüyen desteler,
   kelime-phrasal = ek phrasal). Açılışta yalnız künye (veri->meta) gelir; kartlar deste açılınca (YD.kelimeVeri).
   #kelime[/s/<seviye>]      seviye sekmeleri, günlük hedef, tekrar / zayıf / bugünün kelimeleri, arama, desteler
   #kelime/deste/<id>        kart çevirme (id: '<satır>:<i>' · 'phrasal:<i>' · eski sayı = kelime-1)
   #kelime/test/<id>         10 soruluk karma test: anlam · örnekte boşluk · eşanlam · kalıp
   #kelime/tekrar · /zayif · /bugun · /kart/<sözcük> · /eslestir
   #dilbilgisi[/<konu>]      8 konu haritası; konu sayfasında kural kartları + 3 soru (yds_anahtar 'dilbilgisi-1')
   İlerleme: s.kelime.kutu[sözcük] = {k: 0–5, son, r: satır}; s.kelime.hedef (gün başına yeni sözcük),
             s.kelime.yeni[gün] = n, s.kelime.yanlis[sözcük] = n, s.kelime.seviye; s.dilbilgisi[konu] = {cevap}
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, YD = W.YD; if (!YD) return;
  var esc = YD.esc;
  var ARALIK = [0, 1, 2, 4, 8, 16];   /* kutu → kaç gün sonra tekrar */
  var GUN = 864e5;
  var SEVIYE = [
    { id: 'temel', ad: 'Temel', renk: '#2C7A4B', alt: 'B1–B2: okumada her paragrafta geçen sık sözcükler' },
    { id: 'akademik', ad: 'Akademik çekirdek', renk: '#2D5BD3', alt: 'Akademik metinlerin omurgası: araştırma, değişim, neden-sonuç, tartışma' },
    { id: 'ileri', ad: 'İleri akademik', renk: '#8A5CF6', alt: '70+ puan: daha seyrek, nüanslı akademik sözcükler' },
    { id: 'uzman', ad: 'Uzman', renk: '#C93B2B', alt: '80+ puan: zor kelime soruları ve ağır okuma parçaları' },
    { id: 'phrasal', ad: 'Phrasal verbs', renk: '#1A2A5C', alt: 'YDS kelime sorularının düzenli konuğu: anlam + eşanlam + örnek' }
  ];
  var HEDEFLER = [10, 20, 30, 50];

  /* ---------- veri: satırlar, künye, tembel yükleme ---------- */
  function satirlar() { return YD.bolum('kelime'); }
  function kunye(r) {
    if (r.meta) return r.meta;
    var v = r.veri || {};
    if (v.meta) return v.meta;
    return { seviye: 'akademik', desteler: (v.desteler || []).map(function (d) { return { ad: d.ad, renk: d.renk, n: d.kelimeler.length, ilk: d.kelimeler.slice(0, 3).map(function (w) { return w.w; }) }; }), phrasalN: (v.phrasal || []).length };
  }
  var bekle = {};
  function yukle(id) {
    var r = YD.bul(id); if (!r) return Promise.resolve(null); if (r.veri) return Promise.resolve(r.veri);
    if (!bekle[id]) bekle[id] = (YD.kelimeVeri ? YD.kelimeVeri(id) : Promise.resolve(null)).then(function (v) { delete bekle[id]; return v; });
    return bekle[id];
  }
  function hepsiYukle(f) { return Promise.all(satirlar().filter(f || function () { return true; }).map(function (r) { return yukle(r.id); })); }
  function phrasalKart(p, rid) { return { w: p.pv, t: 'phr. v.', tr: p.tr, aile: [], kalip: [], es: String(p.es || '').split(/,\s*/).filter(Boolean), en: p.en, trc: p.trc, r: rid }; }
  /* seviyenin desteleri (künyeden; kart yüklemeden) */
  function desteler(sev) {
    var L = [];
    if (sev === 'phrasal') {
      var n = 0, ilk = []; satirlar().forEach(function (r) { var m = kunye(r); n += m.phrasalN || 0; if (ilk.length < 3) ilk = ilk.concat(m.phrasalIlk || []); });
      for (var i = 0; i * 20 < n; i++) L.push({ id: 'phrasal:' + i, ad: 'Phrasal verbs ' + (i + 1), renk: '#1A2A5C', n: Math.min(20, n - i * 20), ilk: i ? [] : ilk.slice(0, 3) });
      return L;
    }
    satirlar().forEach(function (r) { var m = kunye(r); if (m.seviye !== sev) return; (m.desteler || []).forEach(function (d, i) { L.push({ id: r.id + ':' + i, ad: d.ad, renk: d.renk, n: d.n, ilk: d.ilk || [] }); }); });
    return L;
  }
  /* yüklenmiş satırlardaki kartlar (eşzamanlı; yüklenmemiş satır atlanır) */
  function yuklu(f) {
    var L = []; satirlar().forEach(function (r) { var v = r.veri; if (!v) return; (v.desteler || []).forEach(function (d) { d.kelimeler.forEach(function (w) { if (!w.r) w.r = r.id; L.push(w); }); }); if (f && f.phrasal) (v.phrasal || []).forEach(function (p) { L.push(phrasalKart(p, r.id)); }); });
    return L;
  }
  async function phrasalHepsi() {
    var rs = satirlar().filter(function (r) { return (kunye(r).phrasalN || 0) > 0; }); await Promise.all(rs.map(function (r) { return yukle(r.id); }));
    var L = []; rs.forEach(function (r) { ((r.veri || {}).phrasal || []).forEach(function (p) { L.push(phrasalKart(p, r.id)); }); }); return L;
  }
  /* deste kartları (eşzamansız) */
  async function desteKart(id) {
    id = String(id);
    if (/^\d+$/.test(id)) id = 'kelime-1:' + id;
    if (id === 'phrasal') id = 'phrasal:0';
    if (/^phrasal:/.test(id)) { var i = +id.split(':')[1] || 0; return (await phrasalHepsi()).slice(i * 20, i * 20 + 20); }
    var p = id.split(':'), v = await yukle(p[0]); if (!v) return [];
    return ((v.desteler || [])[+p[1] || 0] || { kelimeler: [] }).kelimeler.map(function (w) { if (!w.r) w.r = p[0]; return w; });
  }
  function desteAd(id) { id = String(id); if (/^\d+$/.test(id)) id = 'kelime-1:' + id; var b = null; SEVIYE.forEach(function (s) { desteler(s.id).forEach(function (d) { if (d.id === id || (id === 'phrasal' && d.id === 'phrasal:0')) b = d; }); }); return b ? b.ad : 'deste'; }

  /* ---------- ilerleme ---------- */
  function kutu(st) { st.kelime.kutu = st.kelime.kutu || {}; return st.kelime.kutu; }
  function vakti(x, simdi) { return x && (simdi || Date.now()) >= x.son + ARALIK[x.k] * GUN; }
  function tekrarListe(st, simdi) { var k = kutu(st); return yuklu({ phrasal: true }).filter(function (w) { return k[w.w] && k[w.w].k < 5 && vakti(k[w.w], simdi); }).filter(tekil()); }
  function tekrarSay(st, simdi) { var k = kutu(st); return Object.keys(k).filter(function (w) { return k[w].k < 5 && vakti(k[w], simdi); }).length; }
  function tekil() { var g = {}; return function (w) { if (g[w.w]) return false; g[w.w] = 1; return true; }; }
  function gun(d) { return YD.gunAnahtar(d); }
  function notla(st, w, bildi, zor, satir) {
    var k = kutu(st), yeni = !k[w], x = k[w] || { k: 0, son: 0 };
    x.k = bildi ? Math.min(5, x.k + 1) : zor ? Math.max(1, x.k) : 1; x.son = Date.now(); if (satir) x.r = satir; k[w] = x;
    if (yeni) { st.kelime.yeni = st.kelime.yeni || {}; var g = gun(); st.kelime.yeni[g] = (st.kelime.yeni[g] || 0) + 1; var ks = Object.keys(st.kelime.yeni).sort(); while (ks.length > 60) delete st.kelime.yeni[ks.shift()]; }
    if (!bildi && !zor) { st.kelime.yanlis = st.kelime.yanlis || {}; st.kelime.yanlis[w] = (st.kelime.yanlis[w] || 0) + 1; }
    if (bildi && st.kelime.yanlis && st.kelime.yanlis[w] && x.k >= 4) delete st.kelime.yanlis[w];
    return x;
  }
  function hedef(st) { return HEDEFLER.indexOf(+st.kelime.hedef) >= 0 ? +st.kelime.hedef : 20; }
  function bugunYeni(st) { return ((st.kelime.yeni || {})[gun()]) || 0; }
  function zayifSozcuk(st) { var y = st.kelime.yanlis || {}, k = kutu(st); return Object.keys(y).filter(function (w) { return y[w] >= 2 && (!k[w] || k[w].k < 4); }); }
  /* görülmemiş ilk sözcükler (seviye sırasıyla) */
  async function bugununListesi(st, sev, n) {
    var k = kutu(st), L = [];
    var D2 = desteler(sev);
    for (var i = 0; i < D2.length && L.length < n; i++) { var ks = await desteKart(D2[i].id); ks.forEach(function (w) { if (L.length < n && !k[w.w]) L.push(w); }); }
    return L;
  }

  /* ---------- test (saf) ---------- */
  /* örnek cümlede sözcüğü boşluğa çevir (çekimli biçimleri de: analysed, declined, emerges…) */
  function bosalt(en, w) {
    var kok = w.split(' ')[0], govde = kok.length > 5 ? kok.slice(0, kok.length - (/[e]$/.test(kok) ? 1 : 2)) : kok;
    var re = new RegExp('\\b' + govde.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[a-z]*' + (w.indexOf(' ') > 0 ? '(\\s+' + w.split(' ').slice(1).join('\\s+') + ')?' : ''), 'i');
    return re.test(en) ? en.replace(re, '----') : null;
  }
  function karistir(a, tohum) { var b = a.slice(), s = tohum || Math.random() * 1e9; for (var i = b.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; var j = Math.floor(s / 233280 * (i + 1)); var t = b[i]; b[i] = b[j]; b[j] = t; } return b; }
  /* kalıp sorusu: sözcüğün geçtiği bir kalıpta sözcüğü boşalt ("pose a threat to" → "pose a ---- to") */
  function kalipBosalt(w) { var L = (w.kalip || []).map(function (k) { return bosalt(k, w.w); }).filter(function (k) { return k && k !== '----' && /[a-z]/i.test(k.replace('----', '')); }); L.sort(function (a, b) { return b.length - a.length; }); return L[0] || null; }  /* en uzun kalıp = en çok bağlam */
  /* 10 soru: sırayla anlam · boşluk · eşanlam · kalıp; uygun değilse anlam ya da boşluk */
  function testUret(liste, tohum) {
    var ks = karistir(liste, tohum).slice(0, 10);
    return ks.map(function (w, i) {
      var diger = karistir(liste.filter(function (x) { return x.w !== w.w; }), (tohum || 7) + i).slice(0, 4);
      var secs = karistir([w].concat(diger), (tohum || 3) * (i + 2)), tur = ['anlam', 'bosluk', 'esanlam', 'kalip'][i % 4];
      if (tur === 'esanlam') {
        var es = (w.es || [])[0], digerEs = karistir(liste.filter(function (x) { return x.w !== w.w && x.es && x.es[0] && x.es[0] !== es && (w.es || []).indexOf(x.es[0]) < 0; }), (tohum || 5) + i).map(function (x) { return x.es[0]; }).filter(function (e, j, a) { return a.indexOf(e) === j; }).slice(0, 4);
        if (es && digerEs.length === 4) { var S = karistir([es].concat(digerEs), (tohum || 11) * (i + 3)); return { tur: 'esanlam', govde: w.w, ipucu: w.t, secenekler: S, dogru: S.indexOf(es), w: w.w }; }
        tur = 'anlam';
      }
      if (tur === 'kalip') { var kb = kalipBosalt(w); if (kb) return { tur: 'kalip', govde: kb, ipucu: w.tr, secenekler: secs.map(function (x) { return x.w; }), dogru: secs.indexOf(w), w: w.w }; tur = 'bosluk'; }
      var bos = tur === 'bosluk' ? bosalt(w.en, w.w) : null;
      return bos ? { tur: 'bosluk', govde: bos, ipucu: w.trc, secenekler: secs.map(function (x) { return x.w; }), dogru: secs.indexOf(w), w: w.w }
                 : { tur: 'anlam', govde: w.w, ipucu: w.t, secenekler: secs.map(function (x) { return x.tr; }), dogru: secs.indexOf(w), w: w.w };
    });
  }

  function kartHtml(w, ters) {
    return '<div class="yk-kart' + (ters ? ' ters' : '') + '" data-yk-cevir tabindex="0" role="button" aria-label="Kartı çevir">' +
      '<div class="yk-on"><span class="yk-tur mono">' + esc(w.t) + '</span><b>' + esc(w.w) + '</b><small>çevirmek için dokun · boşluk</small></div>' +
      '<div class="yk-arka"><b>' + esc(w.w) + '</b><p class="yk-tr">' + esc(w.tr) + '</p>' +
        (w.aile && w.aile.length ? '<div class="yk-aile"><span class="etiket">aile</span>' + w.aile.map(function (a) { return '<span><em>' + esc(a[0]) + '</em> <small>' + esc(a[1]) + '</small> ' + esc(a[2]) + '</span>'; }).join('') + '</div>' : '') +
        (w.kalip && w.kalip.length ? '<div class="yk-kalip"><span class="etiket">kalıp</span>' + w.kalip.map(function (a) { return '<span>' + esc(a) + '</span>'; }).join('') + '</div>' : '') +
        ((w.es || []).length ? '<div class="yk-es"><span class="etiket">≈</span>' + w.es.map(function (a) { return '<span>' + esc(a) + '</span>'; }).join('') + '</div>' : '') +
        '<p class="yk-ornek">' + esc(w.en) + '<br><small>' + esc(w.trc) + '</small></p></div></div>';
  }
  function bekleHtml(kok) { kok.innerHTML = '<div class="yd-yuk"><span class="yd-cark" aria-hidden="true"></span>Kartlar getiriliyor…</div>'; }
  function rota() { return (location.hash || '').replace(/^#\/?/, ''); }

  /* ---------- lobi: seviye sekmeleri ---------- */
  function lobi(kok, sevSec) {
    var st = YD.durum(), k = kutu(st), tk = tekrarSay(st), zy = zayifSozcuk(st).length, h = hedef(st), by = bugunYeni(st);
    var sev = SEVIYE.filter(function (s) { return s.id === (sevSec || st.kelime.seviye); })[0] || SEVIYE[1];
    if (sevSec && st.kelime.seviye !== sev.id) { st.kelime.seviye = sev.id; YD.durumYaz(st); }
    var toplam = 0, sayi = {}; SEVIYE.forEach(function (s) { sayi[s.id] = desteler(s.id).reduce(function (t, d) { return t + d.n; }, 0); toplam += sayi[s.id]; });
    var gorTop = Object.keys(k).length, ustaTop = Object.keys(k).filter(function (w) { return k[w].k >= 4; }).length;
    var r = 26, C = 2 * Math.PI * r, oran = Math.min(1, by / h);
    var D2 = desteler(sev.id);
    kok.innerHTML = '<section class="yd-ust-bas"><div class="wrap">' +
      '<span class="etiket">kelime hazinesi · ' + toplam.toLocaleString('tr-TR') + ' kart</span><h1 class="disp">Sözcüğü ailesiyle, <span class="yd-alt">kalıbıyla öğren.</span></h1>' +
      '<p class="giris">Dört seviye ve phrasal verbs. Her kart: anlam, sözcük ailesi, kalıp, eşanlamlılar ve örnek cümle. Bildiğin kart kutu atlar; unuttuğun başa döner. ' + gorTop + ' sözcük görüldü, ' + ustaTop + ' usta.</p></div></section>' +
      '<section class="wrap yk-pano">' +
        '<div class="kagit yk-hedef" data-gir="yukari"><svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><circle cx="32" cy="32" r="' + r + '" class="z" fill="none" stroke="#E4DCC8" stroke-width="7"/><circle cx="32" cy="32" r="' + r + '" class="d" fill="none" stroke="#2C7A4B" stroke-width="7" style="stroke-dasharray:' + (C * oran).toFixed(1) + ' ' + C.toFixed(1) + '"/></svg>' +
          '<div><small>bugünün hedefi</small><b>' + by + '/' + h + ' yeni sözcük</b><span class="yk-hedef-s">' + HEDEFLER.map(function (x) { return '<button type="button" data-yk-hedef="' + x + '" aria-pressed="' + (x === h) + '">' + x + '</button>'; }).join('') + '</span></div>' +
          '<a class="btn ana" href="#kelime/bugun">' + (by >= h ? 'Hedef tamam · devam et' : 'Bugünün sözcükleri') + ' →</a></div>' +
        '<div class="yk-pano-d">' +
          '<a class="kagit yk-pd" href="#kelime/tekrar"><b>' + tk + '</b><small>tekrar bekliyor</small></a>' +
          '<a class="kagit yk-pd' + (zy ? ' zayif' : '') + '" href="#kelime/zayif"><b>' + zy + '</b><small>zayıf sözcük</small></a>' +
          '<a class="kagit yk-pd" href="#kelime/eslestir"><b>⇄</b><small>phrasal eşleştirme</small></a>' +
          '<a class="kagit yk-pd" href="#dilbilgisi"><b>⚙</b><small>dil bilgisi haritası</small></a></div>' +
        '<label class="yk-ara"><span class="etiket">ara</span><input type="search" class="inp" data-yk-ara placeholder="sözcük, anlam ya da eşanlam (ör. prevent, önemli)" autocomplete="off"></label><div class="yk-ara-s" data-yk-ara-s hidden></div>' +
      '</section>' +
      '<section class="wrap"><nav class="yk-sev" role="tablist" aria-label="Seviye">' + SEVIYE.map(function (s) { return '<a role="tab" href="#kelime/s/' + s.id + '" aria-selected="' + (s.id === sev.id) + '" style="--t:' + s.renk + '"><b>' + esc(s.ad) + '</b><small>' + (sayi[s.id] ? sayi[s.id] + ' kart' : 'yakında') + '</small></a>'; }).join('') + '</nav>' +
        '<p class="yk-sev-alt">' + esc(sev.alt) + '</p></section>' +
      '<section class="wrap yk-raf">' + (D2.length ? D2.map(function (d, j) {
        return '<article class="yk-kutu" style="--t:' + (d.renk || sev.renk) + ';--i:' + (j % 12) + '" data-gir="yukari" data-yk-deste="' + esc(d.id) + '">' +
          '<div class="yk-kapak" aria-hidden="true">' + d.ilk.slice(0, 3).map(function (w, x) { return '<span style="--x:' + x + '">' + esc(w) + '</span>'; }).join('') + '</div>' +
          '<b>' + esc(d.ad) + '</b><small data-yk-ilerle>' + d.n + ' kart</small>' +
          '<span class="yk-cubuk" aria-hidden="true"><i data-yk-u style="--w:0%"></i><i class="g" data-yk-g style="--w:0%"></i></span>' +
          '<div class="yk-d"><a class="btn ana" href="#kelime/deste/' + esc(d.id) + '">Çalış</a><a class="btn" href="#kelime/test/' + esc(d.id) + '">Test</a></div></article>';
      }).join('') : '<div class="kagit yd-yuk">Bu seviyenin desteleri hazırlanıyor; yakında burada.</div>') + '</section>';
    /* ilerleme: yüklü destelerden hemen, diğerleri arka planda */
    D2.forEach(function (d) { desteKart(d.id).then(function (l) { var el = kok.querySelector('[data-yk-deste="' + d.id + '"]'); if (!el || !l.length) return; var gor = l.filter(function (w) { return k[w.w]; }).length, usta = l.filter(function (w) { return k[w.w] && k[w.w].k >= 4; }).length; el.querySelector('[data-yk-ilerle]').textContent = l.length + ' kart · ' + gor + ' görüldü · ' + usta + ' usta'; el.querySelector('[data-yk-u]').style.setProperty('--w', usta / l.length * 100 + '%'); el.querySelector('[data-yk-g]').style.setProperty('--w', (gor - usta) / l.length * 100 + '%'); }); });
    kok.querySelectorAll('[data-yk-hedef]').forEach(function (b) { b.addEventListener('click', function () { var s = YD.durum(); s.kelime.hedef = +b.getAttribute('data-yk-hedef'); YD.durumYaz(s); lobi(kok, sev.id); }); });
    var ara = kok.querySelector('[data-yk-ara]'), sonuc = kok.querySelector('[data-yk-ara-s]'), zaman = 0;
    if (ara && sonuc) ara.addEventListener('input', function () {
      clearTimeout(zaman); var q = ara.value.trim().toLocaleLowerCase('tr');
      if (q.length < 2) { sonuc.hidden = true; return; }
      zaman = setTimeout(function () {
        sonuc.hidden = false; sonuc.innerHTML = '<p class="yk-bos">aranıyor…</p>';
        hepsiYukle().then(function () {
          var L = yuklu({ phrasal: true }).filter(tekil()).filter(function (w) { return w.w.toLowerCase().indexOf(q) >= 0 || String(w.tr).toLocaleLowerCase('tr').indexOf(q) >= 0 || (w.es || []).some(function (e) { return e.toLowerCase().indexOf(q) >= 0; }); });
          L.sort(function (a, b) { return (a.w.toLowerCase().indexOf(q) === 0 ? 0 : 1) - (b.w.toLowerCase().indexOf(q) === 0 ? 0 : 1) || a.w.localeCompare(b.w); });
          sonuc.innerHTML = L.length ? L.slice(0, 24).map(function (w) { var x = k[w.w]; return '<a class="yk-ara-k" href="#kelime/kart/' + encodeURIComponent(w.w) + '"><b>' + esc(w.w) + '</b> <small>' + esc(w.t) + '</small><span>' + esc(w.tr) + '</span>' + (x ? '<em>' + (x.k >= 4 ? 'usta' : 'kutu ' + x.k) + '</em>' : '') + '</a>'; }).join('') + (L.length > 24 ? '<p class="yk-bos">' + (L.length - 24) + ' sonuç daha; aramayı daralt.</p>' : '') : '<p class="yk-bos">Sonuç yok.</p>';
        });
      }, 200);
    });
  }

  /* ---------- kart akışı (deste, tekrar, zayıf, bugün, tek kart) ---------- */
  function akis(kok, liste, baslik, donus) {
    var i = 0, ters = false, bildi = 0;
    if (!liste.length) { kok.innerHTML = '<section class="wrap yk-akis"><a class="yd-geri" href="#kelime">← kutular</a><div class="kagit yd-yuk">Burada şu an kart yok. 🎉</div></section>'; return; }
    function ciz() {
      if (i >= liste.length) {
        kok.innerHTML = '<section class="wrap yk-akis"><a class="yd-geri" href="#kelime">← kutular</a><div class="kagit yk-bitti" data-gir="dus"><b>' + bildi + '/' + liste.length + '</b><p>kartı bildin. Bilmediklerin yarın yeniden gelecek.</p><div class="yd-bas-d"><a class="btn ana" href="#kelime">Kutulara dön</a>' + (donus ? '<a class="btn" href="' + donus + '">Teste geç</a>' : '') + '</div></div></section>';
        if (W.ACX && W.ACX.girisler) W.ACX.girisler(kok); return;
      }
      var w = liste[i];
      kok.innerHTML = '<section class="wrap yk-akis"><div class="yk-akis-ust"><a class="yd-geri" href="#kelime">← kutular</a><span class="etiket">' + esc(baslik) + ' · ' + (i + 1) + '/' + liste.length + '</span></div>' +
        '<div class="yk-sahne">' + kartHtml(w, ters) + '</div>' +
        '<div class="yk-not"' + (ters ? '' : ' hidden') + '><button type="button" class="btn yk-n0" data-yk-not="0">Bilmiyordum <kbd>1</kbd></button><button type="button" class="btn yk-n1" data-yk-not="1">Zordu <kbd>2</kbd></button><button type="button" class="btn ana yk-n2" data-yk-not="2">Bildim <kbd>3</kbd></button></div></section>';
    }
    function cevir() { ters = !ters; var k = YD.el('.yk-kart', kok); if (k) k.classList.toggle('ters', ters); var n = YD.el('.yk-not', kok); if (n) n.hidden = !ters; }
    function not(v) { if (!ters) return; var s = YD.durum(); notla(s, liste[i].w, v === 2, v === 1, liste[i].r); if (v === 2) bildi++; YD.gunlukEkle(s, 1); YD.durumYaz(s); i++; ters = false; ciz(); }
    kok.onclick = function (e) { if (e.target.closest('[data-yk-cevir]')) cevir(); var n = e.target.closest('[data-yk-not]'); if (n) not(+n.getAttribute('data-yk-not')); };
    function tus(e) { if (e.key === ' ' || e.key === 'Enter') { if (D.activeElement && D.activeElement.tagName === 'BUTTON' && !D.activeElement.hasAttribute('data-yk-cevir')) return; e.preventDefault(); cevir(); } else if (/^[123]$/.test(e.key)) not(+e.key - 1); }
    D.addEventListener('keydown', tus);
    YD.ayril = function () { D.removeEventListener('keydown', tus); kok.onclick = null; };
    ciz();
  }

  /* ---------- test ---------- */
  var TUR_AD = { anlam: 'Anlamı hangisi?', bosluk: 'Boşluğa hangisi gelir?', esanlam: 'Eşanlamlısı hangisi?', kalip: 'Kalıbı hangisi tamamlar?' };
  function test(kok, di, liste) {
    if (!liste.length) return lobi(kok);
    var sorular = testUret(liste), i = 0, dogru = 0, secim = null, top = sorular.length;
    function ciz() {
      if (i >= top) {
        kok.innerHTML = '<section class="wrap yk-akis"><a class="yd-geri" href="#kelime">← kutular</a><div class="kagit yk-bitti" data-gir="dus"><b>' + dogru + '/' + top + '</b><p>' + (dogru >= top * .8 ? 'Bu deste oturuyor.' : 'Kaçırdıkların tekrar kutusuna düştü.') + '</p><div class="yd-bas-d"><a class="btn ana" href="#kelime/test/' + esc(di) + '">Yeni test</a><a class="btn" href="#kelime/deste/' + esc(di) + '">Kartlara dön</a></div></div></section>';
        if (W.ACX && W.ACX.girisler) W.ACX.girisler(kok); return;
      }
      var q = sorular[i], yer = q.tur === 'bosluk' || q.tur === 'kalip';
      kok.innerHTML = '<section class="wrap yk-akis"><div class="yk-akis-ust"><a class="yd-geri" href="#kelime">← kutular</a><span class="etiket">test · ' + (i + 1) + '/' + top + ' · ' + dogru + ' doğru</span></div>' +
        '<div class="ys-kart yk-test" style="--t:#E3A80F"><div class="ys-ust"><span class="ys-tip">' + TUR_AD[q.tur] + '</span></div>' +
        (yer ? '<p class="ys-govde' + (q.tur === 'kalip' ? ' mono' : '') + '">' + esc(q.govde).replace('----', '<span class="ys-bos"></span>') + '</p><p class="yk-tip-ipucu">' + esc(q.ipucu) + '</p>' : '<p class="yk-tw"><b>' + esc(q.govde) + '</b> <small>' + esc(q.ipucu) + '</small></p>') +
        '<div class="ys-sec">' + q.secenekler.map(function (s, j) {
          var c = 'ys-s'; if (secim != null) { if (j === q.dogru) c += ' dogru'; else if (j === secim) c += ' yanlis'; }
          return '<div class="' + c + '"><button type="button" class="ys-sb" data-yk-sec="' + j + '"' + (secim != null ? ' disabled' : '') + '><i class="ys-balon">' + YD.HARF[j] + '</i><span class="ys-st">' + esc(s) + '</span></button></div>';
        }).join('') + '</div>' +
        (secim != null ? '<div class="yl-alt-d"><span></span><button type="button" class="btn ana" data-yk-ileri>' + (i < top - 1 ? 'Sonraki →' : 'Sonuç') + '</button></div>' : '') + '</div></section>';
      var b = YD.el('[data-yk-ileri]', kok); if (b) b.focus({ preventScroll: true });
    }
    kok.onclick = function (e) {
      var s = e.target.closest('[data-yk-sec]');
      if (s && secim == null) { secim = +s.getAttribute('data-yk-sec'); var q = sorular[i], ok = secim === q.dogru, w = liste.filter(function (x) { return x.w === q.w; })[0]; if (ok) dogru++; var st = YD.durum(); notla(st, q.w, ok, false, w && w.r); YD.gunlukEkle(st, 1); YD.durumYaz(st); ciz(); return; }
      if (e.target.closest('[data-yk-ileri]')) { i++; secim = null; ciz(); }
    };
    YD.ayril = function () { kok.onclick = null; };
    ciz();
  }

  /* ---------- phrasal eşleştirme ---------- */
  function eslestir(kok, tum) {
    if (!tum.length) return lobi(kok);
    var tur = 0, puan = 0, t0 = Date.now(), sol = null;
    function yeniTur() { return karistir(tum, Date.now() % 9973).slice(0, 6); }
    var set = yeniTur(), sag = karistir(set, 31), bitti = {};
    function ciz() {
      kok.innerHTML = '<section class="wrap yk-oyun"><div class="yk-akis-ust"><a class="yd-geri" href="#kelime">← kutular</a><span class="etiket">phrasal eşleştirme · tur ' + (tur + 1) + ' · ' + puan + ' eşleşme</span></div>' +
        '<p class="giris">Soldan bir fiil, sağdan anlamını seç.</p><div class="yk-oyun-ic"><div class="yk-oyun-sut">' +
        set.map(function (p) { return '<button type="button" class="yk-oyun-k' + (bitti[p.w] ? ' bitti' : '') + (sol === p.w ? ' sec' : '') + '" data-yk-sol="' + esc(p.w) + '"' + (bitti[p.w] ? ' disabled' : '') + '>' + esc(p.w) + '</button>'; }).join('') +
        '</div><div class="yk-oyun-sut">' + sag.map(function (p) { return '<button type="button" class="yk-oyun-k sag' + (bitti[p.w] ? ' bitti' : '') + '" data-yk-sag="' + esc(p.w) + '"' + (bitti[p.w] ? ' disabled' : '') + '>' + esc(p.tr) + '</button>'; }).join('') + '</div></div></section>';
    }
    kok.onclick = function (e) {
      var a = e.target.closest('[data-yk-sol]'); if (a) { sol = a.getAttribute('data-yk-sol'); ciz(); return; }
      var b = e.target.closest('[data-yk-sag]'); if (!b || !sol) return;
      var hedef2 = b.getAttribute('data-yk-sag');
      if (hedef2 === sol) { bitti[sol] = 1; puan++; sol = null; if (W.ACX && W.ACX.sevin) W.ACX.sevin(); }
      else { b.classList.add('salla'); setTimeout(function () { b.classList.remove('salla'); }, 400); return; }
      if (Object.keys(bitti).length === set.length) { tur++; set = yeniTur(); sag = karistir(set, 31 + tur); bitti = {}; var st = YD.durum(); YD.gunlukEkle(st, 6); st.kelime.eslestir = Math.max(st.kelime.eslestir || 0, puan); YD.durumYaz(st); YD.soyle('Tur bitti: ' + Math.round((Date.now() - t0) / 1000) + ' sn'); t0 = Date.now(); }
      ciz();
    };
    YD.ayril = function () { kok.onclick = null; };
    ciz();
  }

  /* kutudaki sözcüklerin satırlarını yükle (tekrar / zayıf) */
  async function kutuYukle(st, sozcukler) {
    var k = kutu(st), rs = {}; sozcukler.forEach(function (w) { rs[(k[w] && k[w].r) || 'kelime-1'] = 1; });
    if (sozcukler.some(function (w) { return k[w] && !k[w].r; })) satirlar().forEach(function (r) { rs[r.id] = 1; });
    await Promise.all(Object.keys(rs).map(yukle));
  }
  YD.sayfa.kelime = function (kok, p) {
    var h = rota(), sonra = function (f) { bekleHtml(kok); f().then(function (x) { if (rota() === h) x(); }); };
    if (p[0] === 's') return lobi(kok, p[1]);
    if (p[0] === 'deste') return sonra(async function () { var l = await desteKart(p[1]); return function () { akis(kok, l, desteAd(p[1]), /^phrasal/.test(p[1]) ? null : '#kelime/test/' + p[1]); }; });
    if (p[0] === 'test') return sonra(async function () { var l = await desteKart(p[1] || 0); return function () { test(kok, p[1] || 0, l); }; });
    if (p[0] === 'tekrar') return sonra(async function () { var st = YD.durum(), k = kutu(st); await kutuYukle(st, Object.keys(k).filter(function (w) { return k[w].k < 5 && vakti(k[w]); })); return function () { akis(kok, tekrarListe(YD.durum()), 'tekrar'); }; });
    if (p[0] === 'zayif') return sonra(async function () { var st = YD.durum(), z = zayifSozcuk(st); await kutuYukle(st, z); return function () { akis(kok, yuklu({ phrasal: true }).filter(tekil()).filter(function (w) { return z.indexOf(w.w) >= 0; }), 'zayıf sözcükler'); }; });
    if (p[0] === 'bugun') return sonra(async function () { var st = YD.durum(), kalan = Math.max(10, hedef(st) - bugunYeni(st)), sev = st.kelime.seviye || 'akademik'; var l = await bugununListesi(st, sev, kalan); if (!l.length && sev !== 'phrasal') for (var i = 0; i < SEVIYE.length && !l.length; i++) l = await bugununListesi(st, SEVIYE[i].id, kalan); return function () { akis(kok, l, 'bugünün sözcükleri'); }; });
    if (p[0] === 'kart') return sonra(async function () { await hepsiYukle(); var w = decodeURIComponent(p.slice(1).join('/')), l = yuklu({ phrasal: true }).filter(function (x) { return x.w === w; }).slice(0, 1); return function () { akis(kok, l, 'kart'); }; });
    if (p[0] === 'eslestir') return sonra(async function () { var l = await phrasalHepsi(); return function () { eslestir(kok, l); }; });
    lobi(kok);
  };

  /* ---------- dil bilgisi haritası ---------- */
  function dbVeri() { var r = YD.bul('dilbilgisi-1'); return r ? r.veri.konular : []; }
  YD.sayfa.dilbilgisi = function (kok, p) {
    var konular = dbVeri(), st = YD.durum();
    var konu = konular.filter(function (k) { return k.id === p[0]; })[0];
    if (!konu) {
      kok.innerHTML = '<section class="yd-ust-bas"><div class="wrap"><span class="etiket">dil bilgisi haritası</span><h1 class="disp">Sekiz durak, <span class="yd-alt">bütün dil bilgisi soruları.</span></h1>' +
        '<p class="giris">Soru 7–16 ve cloze\'un yarısı bu konulardan gelir. Her durakta kurallar ve üç soru.</p></div></section>' +
        '<section class="wrap yg-harita">' + konular.map(function (k, i) {
          var c = (st.dilbilgisi[k.id] || {}).cevap || {}, d = Object.keys(c).filter(function (x) { return c[x].ok; }).length, n = Object.keys(c).length;
          return '<a class="yg-durak' + (n === k.sorular.length ? ' bitti' : '') + '" href="#dilbilgisi/' + k.id + '" style="--i:' + i + '" data-gir="yukari"><span class="yg-no mono">' + (i + 1) + '</span><b>' + esc(k.ad) + '</b><small>' + (n ? d + '/' + k.sorular.length + ' doğru' : k.kurallar.length + ' kural · ' + k.sorular.length + ' soru') + '</small></a>';
        }).join('') + '</section>';
      return;
    }
    var cev = (st.dilbilgisi[konu.id] || {}).cevap || {}, anah = null;
    function ciz() {
      kok.innerHTML = '<section class="wrap yg-konu"><a class="yd-geri" href="#dilbilgisi">← harita</a>' +
        '<h1 class="disp">' + esc(konu.ad) + '</h1><p class="giris">' + esc(konu.ozet) + '</p>' +
        '<div class="yg-kurallar">' + konu.kurallar.map(function (r, i) { return '<div class="kagit yg-kural" data-gir="dus" style="--r:' + (i % 2 ? .6 : -.6) + 'deg;--d:' + (i * .06) + 's"><b>' + esc(r[0]) + '</b><p>' + esc(r[1]) + '</p><p class="yg-orn">' + esc(r[2]) + '</p></div>'; }).join('') + '</div>' +
        '<h2 class="yg-h">Üç soru</h2><div class="yg-sorular">' + konu.sorular.map(function (q) {
          var c = cev[q.no], ak = konu.id + '-' + q.no;
          return '<div class="yg-soru" data-yg-no="' + q.no + '">' + YD.soru.html(q, { no: q.no, secim: c ? c.s : null, sonuc: c && anah ? { dogru: anah.cevap[ak], aciklama: anah.aciklama[ak] } : null }) + '</div>';
        }).join('') + '</div>' +
        '<div class="yl-alt-d"><span></span>' + (function () { var j = konular.indexOf(konu); return j < konular.length - 1 ? '<a class="btn ana" href="#dilbilgisi/' + konular[j + 1].id + '">Sonraki durak: ' + esc(konular[j + 1].ad) + ' →</a>' : '<a class="btn ana" href="#lab/dilbilgisi">Dil bilgisi laboratuvarı →</a>'; })() + '</div></section>';
    }
    async function sec(no, h) {
      if (cev[no]) return;
      anah = anah || await YD.anahtar('dilbilgisi-1'); if (!anah) { YD.soyle('Cevap anahtarı alınamadı.'); return; }
      var ok = anah.cevap[konu.id + '-' + no] === h, s = YD.durum();
      s.dilbilgisi[konu.id] = s.dilbilgisi[konu.id] || { cevap: {} }; s.dilbilgisi[konu.id].cevap[no] = { s: h, ok: ok };
      cev = s.dilbilgisi[konu.id].cevap; YD.gunlukEkle(s, 1); YD.durumYaz(s); ciz();
    }
    kok.onclick = function (e) { var b = e.target.closest('[data-yd-sec]'); if (!b || b.disabled) return; var q = b.closest('[data-yg-no]'); sec(+q.getAttribute('data-yg-no'), b.getAttribute('data-yd-sec')); };
    YD.ayril = function () { kok.onclick = null; };
    ciz();
    if (Object.keys(cev).length) YD.anahtar('dilbilgisi-1').then(function (a) { anah = a; if (a) ciz(); });
  };

  YD.kelime = { ARALIK: ARALIK, SEVIYE: SEVIYE, HEDEFLER: HEDEFLER, notla: notla, vakti: vakti, tekrarListe: tekrarListe, tekrarSay: tekrarSay, testUret: testUret, bosalt: bosalt, kalipBosalt: kalipBosalt, karistir: karistir,
    desteler: desteler, desteKart: desteKart, kunye: kunye, hedef: hedef, bugunYeni: bugunYeni, zayifSozcuk: zayifSozcuk, bugununListesi: bugununListesi, yuklu: yuklu };
})();
