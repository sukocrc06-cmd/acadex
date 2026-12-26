/* ==========================================================================
   ACADEX — AKILLI ÇALIŞMA SLAYTLARI (js/ozet-slayt.js), 22.11.2026
   NEDEN VAR: Özeti PDF olarak indiren öğrenci, jsPDF'in düz A4 metin dökümünü
   alıyordu (appendStudyCardToDoc). Bu dosya özeti 16:9 "çalışma slaytı" olarak
   gösterir ve indirir: tek fikir = tek slayt, kartlar, tahmini önem yıldızı,
   İngilizce metnin altında kısa Türkçe satır, "sınavda böyle yaz" örnek cevabı,
   5 dakikalık son tekrar sayfası.
     - Slayt verisi (deste) sunucuda üretilir: supabase/functions/ozet-slayt
       (islem:'uret'), study_cards.slayt'ta saklanır; ikinci açılışta model yok.
     - Aynı HTML hem ekranda (görüntüleyici) hem PDF'te kullanılır.
     - PDF: sunucu Cloudflare Browser Run ile vektör PDF basar (islem:'pdf');
       sunucu kapalı / kota dolu ise tarayıcının "PDF olarak kaydet" penceresi.
     - Taşan slayt, gövdesi küçültülerek (zoom) sayfaya sığdırılır (sigdir).
   Dışa açılan: window.AcadexOzetSlayt = { ac, desteHtml, pdfBelgesi, normalize, CSS }
   Testler: tests/ozet-slayt.js
   ========================================================================== */
(function (W) {
  'use strict';
  if (W.AcadexOzetSlayt) return;

  var D = W.document;
  var GEN = 1280, YUK = 720;
  var FONT_URL = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Color+Emoji&display=swap';
  var TURLER = ['harita', 'kartlar', 'vurgu', 'liste', 'formul', 'surec', 'tablo', 'cozum', 'ornek', 'sorular', 'tekrar', 'hata', 'olay', 'alistirma', 'cevaplar', 'dikkat'];
  var RENKLER = ['lacivert', 'turuncu', 'yesil', 'kirmizi'];
  var TUR_RENK = { harita: 'lacivert', kartlar: 'lacivert', surec: 'kirmizi', tablo: 'turuncu', cozum: 'turuncu', vurgu: 'kirmizi', liste: 'lacivert', formul: 'yesil', ornek: 'yesil', sorular: 'kirmizi', tekrar: 'kirmizi', hata: 'kirmizi', olay: 'lacivert', alistirma: 'yesil', cevaplar: 'lacivert', dikkat: 'turuncu' };

  /* ---------------- yardımcılar ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  /* **kalın** dışında biçim yok; önce kaçış, sonra işaret */
  function yaz(s) { return esc(s).replace(/\*\*([^*]+?)\*\*/g, '<b>$1</b>'); }
  function str(v, n) { return typeof v === 'string' ? v.trim().slice(0, n || 400) : (typeof v === 'number' ? String(v) : ''); }
  function dizi(v, n) { return Array.isArray(v) ? v.slice(0, n) : []; }
  function yildizSay(v) { var n = Math.round(+v || 0); return n < 0 ? 0 : (n > 3 ? 3 : n); }
  /* İngilizce parça İngilizce kuralla, Türkçe parça Türkçe kuralla büyür: CSS text-transform
     sayfa dili tr iken "MARKETİNG" yazıyordu. */
  function buyuk(en, trc) { return [String(en || '').toUpperCase(), String(trc || '').toLocaleUpperCase('tr')].filter(Boolean).join(' · '); }
  function yildiz(n) { n = yildizSay(n); return n ? ' <span class="oz-y" aria-label="' + n + ' yıldız">' + new Array(n + 1).join('⭐') + '</span>' : ''; }

  /* Model çıktısı bozuk gelse de çizim patlamasın: türü bilinmeyen slayt atılır,
     dizi alanları kırpılır, metinler dizgeye çevrilir. Sunucudaki normalize ile
     aynı sınırlar (supabase/functions/ozet-slayt/index.ts → desteNormalize). */
  function adimYaz(a) { return a && typeof a === 'object' ? [a.baslik != null ? a.baslik : a.adim, a.metin != null ? a.metin : a.aciklama != null ? a.aciklama : a.islem, a.neden].map(function (x) { return str(x, 200); }).filter(Boolean).join(': ').slice(0, 260) : str(a, 260); }
  function satirYaz(r) { return (Array.isArray(r) ? r : r && typeof r === 'object' ? Object.keys(r).map(function (k) { return r[k]; }) : []).slice(0, 5).map(function (c) { return str(c, 60); }); }
  function normalize(d) {
    d = d && typeof d === 'object' ? d : {};
    var not_ = function (n) { return n && typeof n === 'object' && str(n.metin) ? { tur: /^(uyari|bilgi)$/.test(n.tur) ? n.tur : 'ipucu', simge: str(n.simge, 8), baslik: str(n.baslik, 60), metin: str(n.metin, 360), tr: str(n.tr, 300) } : null; };
    var kart = function (k) { return { simge: str(k && k.simge, 8), baslik: str(k && k.baslik, 80), alt: str(k && k.alt, 40), maddeler: dizi(k && k.maddeler, 5).map(function (m) { return str(m, 180); }).filter(Boolean), metin: str(k && k.metin, 460), tr: str(k && k.tr, 260) }; };
    var out = {
      surum: 1,
      ders: str(d.ders, 80), baslik: str(d.baslik, 140) || 'Study Slides', baslik_tr: str(d.baslik_tr, 140),
      alt: str(d.alt, 140), simge: str(d.simge, 8) || '📘', ikidil: d.ikidil !== false, kaynak: str(d.kaynak, 140),
      slaytlar: []
    };
    var kp = d.kapsama && typeof d.kapsama === 'object' ? d.kapsama : null;
    if (kp) out.kapsama = { bulunan: Number(kp.bulunan) || 0, islenen: Number(kp.islenen) || 0, hesap: Number(kp.hesap) || 0, gorsel: Number(kp.gorsel) || 0 };
    dizi(d.slaytlar, 60).forEach(function (s) {
      if (!s || TURLER.indexOf(s.tur) < 0) return;
      var x = {
        tur: s.tur, renk: RENKLER.indexOf(s.renk) >= 0 ? s.renk : TUR_RENK[s.tur],
        etiket: str(s.etiket, 50), etiket_tr: str(s.etiket_tr, 50), baslik: str(s.baslik, 110), baslik_tr: str(s.baslik_tr, 140),
        yildiz: yildizSay(s.yildiz), not: not_(s.not)
      };
      if (str(s.kaynak, 20)) x.kaynak = str(s.kaynak, 20);
      if (str(s.bolum, 100)) x.bolum = str(s.bolum, 100);
      if (s.tur === 'harita') x.ogeler = dizi(s.ogeler, 10).map(function (o) { return { simge: str(o && o.simge, 8), baslik: str(o && o.baslik, 70), tr: str(o && o.tr, 90), yildiz: yildizSay(o && o.yildiz) }; }).filter(function (o) { return o.baslik; });
      if (s.tur === 'kartlar') { x.kartlar = dizi(s.kartlar, 4).map(kart).filter(function (k) { return k.baslik; }); x.ornek = str(s.ornek, 420); }
      if (s.tur === 'surec') { x.adimlar = dizi(s.adimlar, 6).map(function (a) { return { baslik: str(a && a.baslik, 50), metin: str(a && a.metin, 160), tr: str(a && a.tr, 90), vurgu: !!(a && a.vurgu) }; }).filter(function (a) { return a.baslik; }); x.kartlar = dizi(s.kartlar, 2).map(kart).filter(function (k) { return k.baslik; }); }
      if (s.tur === 'tablo') {
        x.sutunlar = dizi(s.sutunlar, 4).map(function (c) { return str(c, 50); });
        var n = x.sutunlar.length || 2;
        x.satirlar = dizi(s.satirlar, 8).map(function (r) { return dizi(r, n).map(function (c) { return str(c, 150); }); }).filter(function (r) { return r.length && r[0]; });
        x.satir_tr = dizi(s.satir_tr, 8).map(function (t) { return str(t, 90); });
      }
      if (s.tur === 'ornek') {
        x.metin = str(s.metin, 1600);
        x.yan = s.yan && typeof s.yan === 'object' && (str(s.yan.baslik) || dizi(s.yan.maddeler, 1).length) ? { simge: str(s.yan.simge, 8), baslik: str(s.yan.baslik, 60), maddeler: dizi(s.yan.maddeler, 6).map(function (m) { return str(m, 120); }).filter(Boolean), tr: str(s.yan.tr, 200) } : null;
        x.ek = str(s.ek, 300);
      }
      if (s.tur === 'sorular') x.sorular = dizi(s.sorular, 6).map(function (q) { return { soru: str(q && q.soru, 220), tr: str(q && q.tr, 200), ipucu: str(q && q.ipucu, 200), yildiz: yildizSay(q && q.yildiz) }; }).filter(function (q) { return q.soru; });
      if (s.tur === 'vurgu') x.maddeler = dizi(s.maddeler, 8).map(function (m) { return { metin: str(m && m.metin != null ? m.metin : m, 200), tr: str(m && m.tr, 160), kaynak: str(m && m.kaynak, 20) }; }).filter(function (m) { return m.metin; });
      if (s.tur === 'liste') { x.maddeler = dizi(s.maddeler, 10).map(function (m) { return { ad: str(m && m.ad != null ? m.ad : m, 60), aciklama: str(m && m.aciklama, 140), tr: str(m && m.tr, 90) }; }).filter(function (m) { return m.ad; }); x.ipucu = str(s.ipucu, 200); x.ipucu_tr = str(s.ipucu_tr, 160); }
      if (s.tur === 'formul') {
        x.formul = str(s.formul, 160); x.ad = str(s.ad, 80); x.ne_zaman = str(s.ne_zaman, 220); x.ornek = str(s.ornek, 260);
        x.degiskenler = dizi(s.degiskenler, 8).map(function (d) { return { sembol: str(d && d.sembol, 20), anlam: str(d && d.anlam, 120), tr: str(d && d.tr, 90) }; }).filter(function (d) { return d.sembol; });
      }
      if (s.tur === 'cozum') {
        var v = Array.isArray(s.veri) ? { satirlar: s.veri } : s.veri && typeof s.veri === 'object' ? s.veri : {};
        x.veri = { sutunlar: dizi(v.sutunlar, 5).map(function (c) { return str(c, 40); }), satirlar: dizi(v.satirlar, 12).map(satirYaz).filter(function (r) { return r.length; }) };
        x.soru = str(s.soru, 260); x.adimlar = dizi(s.adimlar, 6).map(adimYaz).filter(Boolean);
        x.sonuc = str(s.sonuc, 260); x.sonuc_tr = str(s.sonuc_tr, 200); x.kaynak = str(s.kaynak, 60);
        x.hesap = str(s.hesap, 300); x.birim = str(s.birim, 12); x.kontrol = /^(hesap|kaynak|farkli)$/.test(s.kontrol) ? s.kontrol : '';
      }
      if (s.tur === 'tekrar') x.kutular = dizi(s.kutular, 12).map(function (k) { return { simge: str(k && k.simge, 8), baslik: str(k && k.baslik, 40), metin: str(k && k.metin, 170), tr: str(k && k.tr, 110) }; }).filter(function (k) { return k.baslik; });
      if (s.tur === 'hata') x.satirlar = dizi(s.satirlar, 6).map(function (h) { return { yanlis: str(h && h.yanlis, 170), dogru: str(h && h.dogru, 190), neden: str(h && h.neden, 190) }; }).filter(function (h) { return h.yanlis && h.dogru; });
      if (s.tur === 'olay') x.kutular = dizi(s.kutular, 4).map(function (k) { return { baslik: str(k && k.baslik, 50), metin: str(k && k.metin, 420), tr: str(k && k.tr, 220) }; }).filter(function (k) { return k.baslik && k.metin; });
      if (s.tur === 'alistirma') x.sorular = dizi(s.sorular, 3).map(function (q) { q = q || {}; return { no: Math.max(0, Math.round(Number(q.no) || 0)), soru: str(q.soru, 420), tr: str(q.tr, 320), ipucu: str(q.ipucu, 200), yildiz: yildizSay(q.yildiz), cevap: str(q.cevap, 260), hesap: str(q.hesap, 300), birim: str(q.birim, 12), kontrol: q.kontrol === 'hesap' ? 'hesap' : '' }; }).filter(function (q) { return q.soru && (q.cevap || q.hesap); });
      if (s.tur === 'cevaplar') x.cevaplar = dizi(s.cevaplar, 8).map(function (c) { c = c || {}; return { no: Math.round(Number(c.no) || 0), konu: str(c.konu, 80), cevap: str(c.cevap, 260), hesap: str(c.hesap, 300) }; }).filter(function (c) { return c.no && c.cevap; });
      if (s.tur === 'dikkat') x.maddeler = dizi(s.maddeler, 6).map(function (m) { m = m || {}; return { metin: str(m.metin, 260), tr: str(m.tr, 220), kaynak: str(m.kaynak, 20) }; }).filter(function (m) { return m.metin; });
      var bos = (x.tur === 'hata' && !x.satirlar.length) || (x.tur === 'olay' && x.kutular.length < 2) || (x.tur === 'alistirma' && !x.sorular.length) || (x.tur === 'cevaplar' && !x.cevaplar.length) || (x.tur === 'dikkat' && !x.maddeler.length) || (x.tur === 'harita' && !x.ogeler.length) || (x.tur === 'kartlar' && !x.kartlar.length) || (x.tur === 'surec' && !x.adimlar.length) ||
        (x.tur === 'tablo' && !x.satirlar.length) || (x.tur === 'vurgu' && x.maddeler.length < 2) || (x.tur === 'liste' && x.maddeler.length < 3) || (x.tur === 'formul' && !x.formul) || (x.tur === 'cozum' && (!x.adimlar.length || !(x.sonuc || x.hesap))) || (x.tur === 'ornek' && !x.metin) || (x.tur === 'sorular' && !x.sorular.length) || (x.tur === 'tekrar' && !x.kutular.length);
      if (!bos && x.baslik) out.slaytlar.push(x);
    });
    return out;
  }

  /* ---------------- slayt parçaları ---------------- */
  function tr(t, iki) { return iki && t ? '<p class="oz-tr">' + yaz(t) + '</p>' : ''; }
  /* "1" hücresinin altında yine "1" yazmasın; Türkçesi satırın tamamını yineliyorsa ilk parçası yeter */
  function trGerek(h, t) { t = String(t || '').split('|')[0].trim(); return t && t.toLowerCase() !== String(h || '').trim().toLowerCase() ? t : ''; }
  function notHtml(n, iki) {
    if (!n) return '';
    var simge = n.simge || (n.tur === 'uyari' ? '⚠️' : n.tur === 'bilgi' ? 'ℹ️' : '🎯');
    return '<div class="oz-not oz-not-' + n.tur + '"><span class="oz-not-s">' + esc(simge) + '</span><div><p>' + (n.baslik ? '<b>' + esc(n.baslik) + ':</b> ' : '') + yaz(n.metin) + '</p>' + tr(n.tr, iki) + '</div></div>';
  }
  function kartHtml(k, i, iki) {
    return '<article class="oz-kart oz-r-' + RENKLER[i % RENKLER.length] + '"><h3>' + (k.simge ? '<span class="oz-em">' + esc(k.simge) + '</span> ' : '') + yaz(k.baslik) + '</h3>' +
      (k.alt ? '<span class="oz-rozet">' + esc(k.alt) + '</span>' : '') +
      (k.metin ? '<p class="oz-m">' + yaz(k.metin) + '</p>' : '') +
      (k.maddeler.length ? '<ul>' + k.maddeler.map(function (m) { return '<li>' + yaz(m) + '</li>'; }).join('') + '</ul>' : '') +
      tr(k.tr, iki) + '</article>';
  }
  function paragraflar(metin) {
    return String(metin || '').split(/\n{2,}/).map(function (p) { return p.trim(); }).filter(Boolean).map(function (p) { return '<p>' + yaz(p).replace(/\n/g, '<br>') + '</p>'; }).join('');
  }

  var GOVDE = {
    harita: function (s, iki) {
      var n = s.ogeler.length, kol = n <= 4 ? 2 : (n <= 6 ? 3 : (n === 9 ? 3 : n === 10 ? 5 : 4));
      return '<div class="oz-harita" style="grid-template-columns:repeat(' + kol + ',1fr)">' + s.ogeler.map(function (o, i) {
        return '<div class="oz-hk oz-r-' + RENKLER[i % RENKLER.length] + '"><span class="oz-hk-no">' + (i + 1) + '</span>' + (o.simge ? '<span class="oz-hk-s">' + esc(o.simge) + '</span>' : '') +
          '<div><b>' + yaz(o.baslik) + '</b>' + yildiz(o.yildiz) + tr(o.tr, iki) + '</div></div>';
      }).join('') + '</div>';
    },
    kartlar: function (s, iki) {
      return '<div class="oz-kartlar" style="grid-template-columns:repeat(' + s.kartlar.length + ',1fr)">' + s.kartlar.map(function (k, i) { return kartHtml(k, i, iki); }).join('') + '</div>' +
        (s.ornek ? '<div class="oz-ornek oz-ornek-kisa"><p>' + yaz(s.ornek) + '</p></div>' : '');
    },
    surec: function (s, iki) {
      return '<div class="oz-surec">' + s.adimlar.map(function (a, i) {
        return (i ? '<span class="oz-ok" aria-hidden="true">→</span>' : '') + '<div class="oz-adim' + (a.vurgu ? ' oz-vurgu' : '') + '"><h4><span class="oz-no">' + (i + 1) + '</span> ' + yaz(a.baslik) + (a.vurgu ? ' ⭐' : '') + '</h4>' +
          (a.metin ? '<p>' + yaz(a.metin) + '</p>' : '') + tr(a.tr, iki) + '</div>';
      }).join('') + '</div>' +
        (s.kartlar.length ? '<div class="oz-kartlar oz-kartlar-alt" style="grid-template-columns:repeat(' + s.kartlar.length + ',1fr)">' + s.kartlar.map(function (k, i) { return kartHtml(k, i + 3, iki); }).join('') + '</div>' : '');
    },
    tablo: function (s, iki) {
      return '<table class="oz-tablo"><thead><tr>' + s.sutunlar.map(function (c) { return '<th>' + yaz(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        s.satirlar.map(function (r, i) {
          return '<tr>' + r.map(function (c, j) { return '<td>' + (j ? yaz(c) : '<b>' + yaz(c) + '</b>' + (iki && trGerek(r[0], s.satir_tr[i]) ? '<small class="oz-tr">' + yaz(trGerek(r[0], s.satir_tr[i])) + '</small>' : '')) + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table>';
    },
    /* hocanın vurguları (25.11.2026): belgedeki KEY IDEA / MAIN IDEA / Remember satırları */
    vurgu: function (s, iki) {
      return '<ol class="oz-vurgular' + (s.maddeler.length > 4 ? ' oz-iki' : '') + '">' + s.maddeler.map(function (m, i) {
        return '<li><span class="oz-no">' + (i + 1) + '</span><div><p class="oz-vm">' + yaz(m.metin) + (m.kaynak ? ' <small class="oz-kaynak-i">' + esc(m.kaynak) + '</small>' : '') + '</p>' + tr(m.tr, iki) + '</div></li>';
      }).join('') + '</ol>';
    },
    /* ezber kartı (25.11.2026): numaralı liste, her madde bir kutu + akılda tutma ipucu */
    liste: function (s, iki) {
      var n = s.maddeler.length, kol = n <= 4 ? n : n <= 6 ? 3 : n <= 8 ? 4 : 5;
      return '<div class="oz-liste" style="grid-template-columns:repeat(' + kol + ',1fr)">' + s.maddeler.map(function (m, i) {
        return '<div class="oz-lm oz-r-' + RENKLER[i % RENKLER.length] + '"><span class="oz-lm-no">' + (i + 1) + '</span><b>' + yaz(m.ad) + '</b>' + (m.aciklama ? '<p>' + yaz(m.aciklama) + '</p>' : '') + tr(m.tr, iki) + '</div>';
      }).join('') + '</div>' +
        (s.ipucu ? '<div class="oz-not oz-not-ipucu"><span class="oz-not-s">🧠</span><div><p><b>' + (iki ? 'Memory trick' : 'Akılda tut') + ':</b> ' + yaz(s.ipucu) + '</p>' + tr(s.ipucu_tr, iki) + '</div></div>' : '');
    },
    /* formül kartı (25.11.2026): büyük formül, her sembolün anlamı, ne zaman kullanılır, mini örnek */
    formul: function (s, iki) {
      return '<div class="oz-formul-k">' + (s.ad ? '<p class="oz-f-ad">' + yaz(s.ad) + '</p>' : '') + '<p class="oz-f' + (s.formul.length > 34 ? ' oz-f-uzun' : '') + '">' + esc(s.formul) + '</p></div>' +
        '<div class="oz-f-izgara' + (s.degiskenler.length ? '' : ' oz-tek') + '">' + (s.degiskenler.length ? '<table class="oz-tablo oz-f-tab"><tbody>' + s.degiskenler.map(function (d) {
          return '<tr><td class="oz-f-sem">' + esc(d.sembol) + '</td><td>' + yaz(d.anlam) + (iki && d.tr ? '<small class="oz-tr">' + yaz(d.tr) + '</small>' : '') + '</td></tr>';
        }).join('') + '</tbody></table>' : '') +
        '<div class="oz-yan-k">' + (s.ne_zaman ? '<div class="oz-yan"><h4>🎯 ' + (iki ? 'When to use' : 'Ne zaman kullanılır') + '</h4><p>' + yaz(s.ne_zaman) + '</p></div>' : '') +
        (s.ornek ? '<div class="oz-ek"><b>' + (iki ? 'Example' : 'Örnek') + ':</b> ' + yaz(s.ornek) + '</div>' : '') + '</div></div>';
    },
    /* çözümlü sayısal örnek (24.11.2026): solda kaynağın veri tablosu, sağda adım adım çözüm, altta sonuç */
    cozum: function (s, iki) {
      var tablo = s.veri.satirlar.length ? '<table class="oz-tablo oz-veri">' + (s.veri.sutunlar.length ? '<thead><tr>' + s.veri.sutunlar.map(function (c) { return '<th>' + yaz(c) + '</th>'; }).join('') + '</tr></thead>' : '') +
        '<tbody>' + s.veri.satirlar.map(function (r) { return '<tr>' + r.map(function (c, j) { return '<td>' + (j ? '<span class="oz-sayi">' + yaz(c) + '</span>' : '<b>' + yaz(c) + '</b>') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>' : '';
      return (s.soru ? '<p class="oz-soru-satir"><span class="oz-soru-et">❓</span>' + yaz(s.soru) + '</p>' : '') +
        '<div class="oz-cozum' + (tablo ? '' : ' oz-tek') + '">' + (tablo ? '<div class="oz-veri-k">' + tablo + (s.kaynak ? '<small class="oz-kaynak">' + esc(s.kaynak) + '</small>' : '') + '</div>' : '') +
        '<ol class="oz-adimlar">' + s.adimlar.map(function (a, i) { return '<li><span class="oz-no">' + (i + 1) + '</span><p>' + yaz(a) + '</p></li>'; }).join('') + '</ol></div>' +
        '<div class="oz-sonuc' + (s.kontrol === 'farkli' ? ' oz-sonuc-f' : '') + '"><span class="oz-sonuc-et">' + (s.kontrol === 'farkli' ? '❗' : '✅') + '</span><div><p><b>' + yaz(s.sonuc) + '</b></p>' + tr(s.sonuc_tr, iki) + '</div>' +
        (s.kontrol === 'hesap' ? '<span class="oz-kontrol">✓ ' + (iki ? 'recalculated' : 'yeniden hesaplandı') + '</span>' : '') + '</div>';
    },
    ornek: function (s, iki) {
      var yan = s.yan ? '<aside class="oz-yan"><h4>' + (s.yan.simge ? esc(s.yan.simge) + ' ' : '🧩 ') + yaz(s.yan.baslik) + '</h4>' + s.yan.maddeler.map(function (m) { return '<p>' + yaz(m) + '</p>'; }).join('') + tr(s.yan.tr, iki) + '</aside>' : '';
      var ek = s.ek ? '<div class="oz-ek">' + yaz(s.ek) + '</div>' : '';
      return '<div class="oz-ornek-izgara' + (yan || ek ? ' oz-iki' : '') + '"><div class="oz-ornek">' + paragraflar(s.metin) + '</div>' + (yan || ek ? '<div class="oz-yan-k">' + yan + ek + '</div>' : '') + '</div>';
    },
    /* 26.12.2026: sık hata tablosu, örnek olay, alıştırma (cevabı sondaki anahtarda), ders notu uyarıları */
    hata: function (s, iki) {
      return '<table class="oz-tablo oz-hata"><thead><tr><th>✗ ' + (iki ? 'Mistake' : 'Hata') + '</th><th>✓ ' + (iki ? 'Correct' : 'Doğrusu') + '</th><th>' + (iki ? 'Why' : 'Neden') + '</th></tr></thead><tbody>' +
        s.satirlar.map(function (h) { return '<tr><td>' + yaz(h.yanlis) + '</td><td>' + yaz(h.dogru) + '</td><td>' + yaz(h.neden) + '</td></tr>'; }).join('') + '</tbody></table>';
    },
    olay: function (s, iki) {
      return '<div class="oz-olay">' + s.kutular.map(function (k, i) { return '<div class="oz-olay-k oz-r-' + RENKLER[i % RENKLER.length] + '"><h4><span class="oz-no">' + (i + 1) + '</span> ' + yaz(k.baslik) + '</h4><p>' + yaz(k.metin) + '</p>' + tr(k.tr, iki) + '</div>'; }).join('') + '</div>';
    },
    alistirma: function (s, iki) {
      return '<ol class="oz-alis">' + s.sorular.map(function (q, i) {
        return '<li><span class="oz-no">' + (q.no || i + 1) + '</span><div><p class="oz-soru">' + yaz(q.soru) + yildiz(q.yildiz) + '</p>' + tr(q.tr, iki) + (q.ipucu ? '<p class="oz-ipucu">💡 ' + yaz(q.ipucu) + '</p>' : '') + '<div class="oz-alan" aria-hidden="true"></div></div></li>';
      }).join('') + '</ol><p class="oz-alis-not">' + (iki ? 'Solve it first. Answers are in the Answer Key at the end · Önce kendin çöz, cevaplar sondaki anahtarda.' : 'Önce kendin çöz; cevaplar sondaki cevap anahtarında. Alıştırma verileri örnektir.') + '</p>';
    },
    cevaplar: function (s, iki) {
      return '<ol class="oz-cevap' + (s.cevaplar.length > 4 ? ' oz-iki' : '') + '">' + s.cevaplar.map(function (c) {
        return '<li><span class="oz-no">' + c.no + '</span><div>' + (c.konu ? '<small>' + yaz(c.konu) + '</small>' : '') + '<p>' + yaz(c.cevap) + '</p>' + (c.hesap ? '<code>' + esc(c.hesap) + '</code>' : '') + '</div></li>';
      }).join('') + '</ol>';
    },
    dikkat: function (s, iki) {
      return '<ol class="oz-vurgular oz-dikkat">' + s.maddeler.map(function (m, i) {
        return '<li><span class="oz-no">' + (i + 1) + '</span><div><p class="oz-vm">' + yaz(m.metin) + (m.kaynak ? ' <small class="oz-kaynak-i">' + esc(m.kaynak) + '</small>' : '') + '</p>' + tr(m.tr, iki) + '</div></li>';
      }).join('') + '</ol><p class="oz-alis-not">' + (iki ? 'Found automatically by Acadex; compare with your own notes · Acadex otomatik buldu, kendi notlarınla karşılaştır.' : 'Bunları Acadex otomatik buldu; kendi notlarınla karşılaştır.') + '</p>';
    },
    sorular: function (s, iki) {
      return '<ol class="oz-sorular' + (s.sorular.length > 3 ? ' oz-iki' : '') + '">' + s.sorular.map(function (q, i) {
        return '<li><span class="oz-no">' + (i + 1) + '</span><div><p class="oz-soru">' + yaz(q.soru) + yildiz(q.yildiz) + '</p>' + tr(q.tr, iki) + (q.ipucu ? '<p class="oz-ipucu">💡 ' + yaz(q.ipucu) + '</p>' : '') + '</div></li>';
      }).join('') + '</ol>';
    },
    tekrar: function (s, iki) {
      var n = s.kutular.length, kol = n <= 6 ? 3 : 4, satirRenk = ['kirmizi', 'turuncu', 'sari'];
      return '<div class="oz-tekrar" style="grid-template-columns:repeat(' + kol + ',1fr)">' + s.kutular.map(function (k, i) {
        var son = i === n - 1 && n > 3;
        return '<div class="oz-tk oz-r-' + (son ? 'koyu' : satirRenk[Math.floor(i / kol) % 3]) + '"><h4>' + (k.simge ? esc(k.simge) + ' ' : '') + yaz(k.baslik) + '</h4><p>' + yaz(k.metin) + '</p>' + tr(k.tr, iki) + '</div>';
      }).join('') + '</div>';
    }
  };

  function slaytHtml(s, no, iki) {
    var etiket = buyuk(s.etiket, iki ? s.etiket_tr : '');
    var kucukBaslik = s.tur === 'tekrar';
    return '<section class="oz-s oz-t-' + s.tur + (kucukBaslik ? ' oz-kb' : '') + (s.tur === 'kartlar' && s.kartlar.length === 1 ? ' oz-tekk' : '') + '" data-no="' + no + '">' + (s.bolum ? '<span class="oz-bolum">' + yaz(s.bolum) + '</span>' : '') +
      '<header class="oz-bas">' + (etiket ? '<span class="oz-etiket oz-e-' + s.renk + '">' + esc(etiket) + '</span>' : '') +
      (kucukBaslik ? '' : '<h2>' + yaz(s.baslik) + yildiz(s.yildiz) + '</h2>' + tr(s.baslik_tr, iki).replace('oz-tr', 'oz-alt')) + '</header>' +
      '<div class="oz-govde">' + GOVDE[s.tur](s, iki) + notHtml(s.not, iki) + '</div>' +
      '<span class="oz-sayfa">' + (s.kaynak && s.tur !== 'cozum' ? '<i>' + esc(s.kaynak) + '</i> ' : '') + no + '</span></section>';
  }

  function kapakHtml(d) {
    var iki = d.ikidil;
    var efs = iki ? [['⭐⭐⭐', 'core idea / sınavda çok olası'], ['⭐⭐', 'important / önemli'], ['⭐', 'know the basics / temeli bil']]
      : [['⭐⭐⭐', 'sınavda çok olası'], ['⭐⭐', 'önemli'], ['⭐', 'temeli bil']];
    return '<section class="oz-s oz-kapak" data-no="1"><div class="oz-kapak-ic">' +
      '<p class="oz-k-ust">' + esc(iki ? buyuk([d.ders, 'Smart Study Slides'].filter(Boolean).join(' · ')) : buyuk('', [d.ders, 'Akıllı Çalışma Slaytları'].filter(Boolean).join(' · '))) + '</p>' +
      '<h1>' + yaz(d.baslik) + '</h1>' + (iki && d.baslik_tr ? '<p class="oz-k-tr">' + yaz(d.baslik_tr) + '</p>' : '') +
      (d.alt ? '<p class="oz-k-alt">' + yaz(d.alt) + '</p>' : '') +
      '<p class="oz-k-not">' + (iki ? 'Basit İngilizce + Türkçe · Tahmini önem yıldızlı · Örnek cevaplı' : 'Kısa ve net · Tahmini önem yıldızlı · Örnek cevaplı') + '</p></div>' +
      '<div class="oz-k-simge" aria-hidden="true">' + esc(d.simge) + '</div>' +
      '<div class="oz-k-efs">' + efs.map(function (e) { return '<span>' + e[0] + ' = ' + esc(e[1]) + '</span>'; }).join('') + '</div>' +
      '<p class="oz-k-kaynak">' + esc((d.kaynak ? 'Kaynak: ' + d.kaynak + ' · ' : '') + 'Acadex · Yıldızlar tahminidir, hocanın vurgusuna göre değişebilir.') + '</p></section>';
  }

  function desteHtml(d) {
    d = normalize(d);
    return kapakHtml(d) + d.slaytlar.map(function (s, i) { return slaytHtml(s, i + 2, d.ikidil); }).join('');
  }

  /* ---------------- stil (ekran + PDF aynı) ---------------- */
  var CSS = [
    '.oz-s{--lac:#1E2A4A;--tur:#E8743B;--yes:#127A5A;--kir:#D2475A;--sar:#F0B43C;--zem:#FAF7F0;--k:1;position:relative;box-sizing:border-box;width:1280px;height:720px;overflow:hidden;background:var(--zem);color:var(--lac);',
    "font-family:Inter,'Noto Color Emoji',system-ui,-apple-system,'Segoe UI',sans-serif;padding:44px 56px 40px;display:block;-webkit-print-color-adjust:exact;print-color-adjust:exact}",
    /* sıfırlama :where ile: özgüllüğü 0, yoksa .oz-tr / .oz-m / .oz-k-tr gibi sınıfların boşluğunu eziyordu (yazılar yapışıktı) */
    '.oz-s *{box-sizing:border-box}:where(.oz-s) :where(p,h1,h2,h3,h4,ul,ol){margin:0;padding:0}.oz-s b{font-weight:700}',
    '.oz-bas{flex:none}.oz-etiket{display:inline-block;padding:6px 13px;border-radius:999px;color:#fff;font-size:12.5px;font-weight:800;letter-spacing:.12em;background:var(--kir)}',
    '.oz-e-lacivert{background:var(--lac)}.oz-e-turuncu{background:var(--tur)}.oz-e-yesil{background:var(--yes)}',
    '.oz-bas h2{margin-top:14px;font-size:40px;line-height:1.12;font-weight:800;letter-spacing:-.025em}.oz-y{font-size:.8em;letter-spacing:-.05em;white-space:nowrap}',
    '.oz-alt{margin-top:6px;font-size:21px;font-weight:500;color:var(--yes)}',
    '.oz-govde{margin-top:24px;zoom:var(--k)}',
    '.oz-tr{margin-top:6px;font-size:13.5px;line-height:1.45;color:var(--yes)}',
    /* kartlar */
    '.oz-kartlar{display:grid;gap:18px;align-items:stretch}.oz-kartlar-alt{margin-top:18px}',
    '.oz-kart{background:#fff;border-radius:14px;border-top:6px solid var(--lac);box-shadow:0 1px 3px rgba(30,42,74,.07);padding:18px 22px 20px}',
    '.oz-r-turuncu{border-top-color:var(--tur)}.oz-r-yesil{border-top-color:var(--yes)}.oz-r-kirmizi{border-top-color:var(--kir)}.oz-r-sari{border-top-color:var(--sar)}',
    '.oz-kart h3{font-size:19.5px;line-height:1.25;font-weight:800}.oz-em{font-weight:400}',
    '.oz-rozet{display:inline-block;margin-top:8px;padding:3px 9px;border-radius:6px;background:#EEF0F5;font-size:12.5px;font-weight:700}',
    '.oz-m{margin-top:8px;font-size:15.5px;line-height:1.5}',
    '.oz-kart ul{list-style:none;margin-top:9px}.oz-kart li{position:relative;padding-left:15px;font-size:15.5px;line-height:1.45;margin-top:4px}',
    '.oz-kart li:before{content:"";position:absolute;left:0;top:.62em;width:6px;height:6px;border-radius:50%;background:var(--tur)}',
    '.oz-ornek{background:#fff;border-radius:14px;border-left:6px solid var(--yes);box-shadow:0 1px 3px rgba(30,42,74,.07);padding:18px 24px;font-size:15.5px;line-height:1.65}',
    '.oz-ornek p+p{margin-top:12px}.oz-ornek-kisa{margin-top:18px}',
    /* not kutusu */
    '.oz-not{display:flex;gap:16px;align-items:center;margin-top:18px;padding:15px 20px;border:2px dashed var(--sar);background:#FFF6DC;border-radius:14px;font-size:15.5px;line-height:1.5}',
    '.oz-not-s{font-size:30px;line-height:1;flex:none}.oz-not .oz-tr{font-size:14.5px;margin-top:2px}',
    '.oz-not-uyari{border-color:var(--kir);background:#FDECEE}.oz-not-bilgi{border:none;background:#E4F3EC;color:#0D5A43}',
    /* harita */
    '.oz-harita{display:grid;gap:14px}.oz-hk{display:flex;gap:12px;align-items:flex-start;background:#fff;border-radius:14px;border-top:5px solid var(--lac);padding:16px 18px;box-shadow:0 1px 3px rgba(30,42,74,.07);font-size:16.5px;line-height:1.35}',
    '.oz-hk-no{flex:none;width:28px;height:28px;border-radius:50%;background:var(--lac);color:#fff;font-size:14px;font-weight:800;display:flex;align-items:center;justify-content:center}.oz-hk-s{font-size:26px;line-height:1}',
    /* süreç */
    '.oz-surec{display:flex;align-items:stretch;gap:8px}.oz-ok{flex:none;align-self:center;font-size:24px;color:#8A93A8}',
    '.oz-adim{flex:1;background:#fff;border-radius:14px;border-top:6px solid #CBD2DF;padding:14px 15px;box-shadow:0 1px 3px rgba(30,42,74,.07);font-size:14.5px;line-height:1.45}',
    '.oz-adim h4{font-size:16px;line-height:1.25;font-weight:800;margin-bottom:6px}.oz-vurgu{border-top-color:var(--kir);background:#FFF5F6}',
    '.oz-no{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:var(--lac);color:#fff;font-size:12.5px;font-weight:800;vertical-align:1px}',
    /* tablo */
    '.oz-tablo{width:100%;border-collapse:separate;border-spacing:0;border-radius:14px;overflow:hidden;background:#fff;box-shadow:0 1px 3px rgba(30,42,74,.07);font-size:15px;line-height:1.45}',
    '.oz-tablo th{background:var(--lac);color:#fff;text-align:left;padding:12px 16px;font-weight:700}.oz-tablo td{padding:9px 16px;border-top:1px solid #E8EBF1;vertical-align:top}',
    '.oz-tablo tbody tr:nth-child(even) td{background:#F7F8FB}.oz-tablo small.oz-tr{display:block;font-size:12.5px;font-weight:400}',
    /* örnek cevap */
    '.oz-ornek-izgara.oz-iki{display:grid;grid-template-columns:1.65fr 1fr;gap:18px;align-items:start}.oz-yan-k{display:grid;gap:14px}',
    '.oz-yan{background:#fff;border-radius:14px;border-top:6px solid var(--lac);padding:16px 20px;box-shadow:0 1px 3px rgba(30,42,74,.07);font-size:15px;line-height:1.55}.oz-yan h4{font-size:18px;font-weight:800;margin-bottom:8px}.oz-yan p+p{margin-top:7px}',
    '.oz-ek{background:#E4F3EC;color:#0D5A43;border-radius:14px;padding:16px 20px;font-size:14.5px;line-height:1.55}',
    /* sorular */
    '.oz-sorular{list-style:none;display:grid;gap:14px}.oz-sorular.oz-iki{grid-template-columns:1fr 1fr}',
    '.oz-sorular li{display:flex;gap:14px;background:#fff;border-radius:14px;padding:16px 20px;box-shadow:0 1px 3px rgba(30,42,74,.07);border-left:6px solid var(--kir)}',
    '.oz-sorular .oz-no{flex:none;width:30px;height:30px;font-size:14px;background:var(--kir)}.oz-soru{font-size:16.5px;line-height:1.4;font-weight:700}',
    '.oz-ipucu{margin-top:7px;font-size:13.5px;line-height:1.45;color:#5B6478}',
    /* vurgu, ezber kartı, formül */
    '.oz-vurgular{list-style:none;display:grid;gap:12px}.oz-vurgular.oz-iki{grid-template-columns:1fr 1fr}',
    '.oz-vurgular li{display:flex;gap:14px;align-items:flex-start;background:#fff;border-radius:14px;padding:14px 18px;box-shadow:0 1px 3px rgba(30,42,74,.07);border-left:6px solid var(--kir)}',
    '.oz-vurgular .oz-no{flex:none;width:28px;height:28px;background:var(--kir)}.oz-vm{font-size:16.5px;line-height:1.45;font-weight:600}.oz-kaynak-i{font-size:12px;font-weight:500;color:#7A8296}',
    '.oz-liste{display:grid;gap:12px}.oz-lm{position:relative;background:#fff;border-radius:14px;border-top:6px solid var(--lac);padding:14px 16px 16px;box-shadow:0 1px 3px rgba(30,42,74,.07);font-size:14.5px;line-height:1.4}',
    '.oz-lm b{display:block;font-size:17px;font-weight:800;margin:4px 0 4px}.oz-lm-no{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;background:var(--lac);color:#fff;font-size:13px;font-weight:800}',
    '.oz-formul-k{text-align:center;background:#fff;border-radius:16px;padding:20px 24px;box-shadow:0 1px 3px rgba(30,42,74,.07);border:2px solid #CFE8DD}',
    '.oz-f-ad{font-size:15px;font-weight:700;color:var(--yes);letter-spacing:.04em}.oz-f{margin-top:6px;font-size:44px;font-weight:800;letter-spacing:.01em;line-height:1.15}.oz-f-uzun{font-size:27px;line-height:1.3;overflow-wrap:anywhere}',
    '.oz-f-izgara{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:18px;margin-top:18px;align-items:start}.oz-f-izgara.oz-tek{grid-template-columns:1fr}',
    '.oz-f-sem{min-width:90px;text-align:center;font-size:18px;font-weight:800;color:var(--yes)}.oz-f-tab small.oz-tr{display:block;font-size:12.5px}',
    /* çözümlü sayısal örnek */
    '.oz-soru-satir{display:flex;gap:10px;align-items:flex-start;margin-bottom:16px;font-size:17px;line-height:1.45;font-weight:600}.oz-soru-et{font-size:20px;line-height:1.2}',
    '.oz-cozum{display:grid;grid-template-columns:minmax(0,.95fr) minmax(0,1.25fr);gap:20px;align-items:start}.oz-cozum.oz-tek{grid-template-columns:1fr}',
    '.oz-veri td,.oz-veri th{text-align:center}.oz-veri td:first-child,.oz-veri th:first-child{text-align:left}.oz-sayi{font-size:20px;font-weight:800;color:var(--tur)}',
    '.oz-kaynak{display:block;margin-top:6px;font-size:12px;color:#7A8296}',
    '.oz-adimlar{list-style:none;display:grid;gap:10px}.oz-adimlar li{display:flex;gap:12px;align-items:flex-start;background:#fff;border-radius:12px;padding:12px 16px;box-shadow:0 1px 3px rgba(30,42,74,.07);font-size:15.5px;line-height:1.45}',
    '.oz-adimlar .oz-no{flex:none;background:var(--tur)}',
    '.oz-sonuc{display:flex;gap:14px;align-items:center;margin-top:16px;padding:14px 20px;border-radius:14px;background:#E4F3EC;color:#0D5A43;font-size:16.5px;line-height:1.45}.oz-sonuc-et{font-size:26px}',
    '.oz-sonuc>div{flex:1}.oz-sonuc-f{background:#FFF1DE;color:#7A4312}.oz-kontrol{flex:none;padding:4px 10px;border-radius:999px;background:#fff;font-size:12.5px;font-weight:700}',
    /* sık hata, örnek olay, alıştırma, cevap anahtarı */
    '.oz-hata th:nth-child(1){background:var(--kir);width:32%}.oz-hata th:nth-child(2){background:var(--yes);width:36%}.oz-hata td{padding:12px 16px}.oz-hata td:nth-child(2){font-weight:600}',
    '.oz-olay{display:grid;grid-template-columns:1fr 1fr;gap:16px}.oz-olay-k{background:#fff;border-radius:14px;border-top:6px solid var(--lac);padding:16px 20px;box-shadow:0 1px 3px rgba(30,42,74,.07);font-size:15.5px;line-height:1.5}.oz-olay-k h4{font-size:17.5px;font-weight:800;margin-bottom:6px}.oz-olay-k:last-child:nth-child(odd){grid-column:1/-1}',
    '.oz-alis{list-style:none;display:grid;gap:14px}.oz-alis li,.oz-cevap li{display:flex;gap:14px;background:#fff;border-radius:14px;padding:16px 20px;box-shadow:0 1px 3px rgba(30,42,74,.07);border-left:6px solid var(--yes)}.oz-alis li>div,.oz-cevap li>div{flex:1;min-width:0}',
    '.oz-alis .oz-no,.oz-cevap .oz-no{flex:none;width:30px;height:30px;font-size:14px;background:var(--yes)}.oz-alan{height:64px;margin-top:10px;border-radius:8px;background:repeating-linear-gradient(#0000 0 30px,#DDE3EC 30px 31px)}.oz-alis-not{margin-top:12px!important;font-size:13px;color:#5B6478}',
    '.oz-cevap{list-style:none;display:grid;gap:12px}.oz-cevap.oz-iki{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.oz-cevap li{border-left-color:var(--lac);padding:12px 18px;font-size:15px;line-height:1.45}.oz-cevap .oz-no{background:var(--lac)}.oz-cevap small{color:#5B6478;font-size:12.5px}.oz-cevap p{font-weight:600}',
    ".oz-cevap code{display:block;margin-top:5px;padding:5px 9px;border-radius:7px;background:#EEF0F5;font:500 12.5px/1.4 Consolas,Menlo,monospace;overflow-wrap:anywhere}.oz-dikkat li{border-left-color:var(--tur)}.oz-dikkat .oz-no{background:var(--tur)}.oz-sayfa i{font-style:normal;margin-right:8px}",
    /* konu şeridi, tek kartlı slayt (metin solda, maddeler sağda) */
    '.oz-rozet{margin-bottom:3px}.oz-bolum{position:absolute;right:56px;top:50px;max-width:420px;font-size:14px;font-weight:700;color:#5B6478;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.oz-kart ul+.oz-tr{margin-top:12px}',
    '.oz-tekk .oz-kart{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);column-gap:34px;padding:26px 32px;align-content:start}.oz-tekk .oz-kart>*{grid-column:1}.oz-tekk .oz-kart h3{font-size:24px}.oz-tekk .oz-kart .oz-rozet{justify-self:start}.oz-tekk .oz-m{font-size:18px;line-height:1.55}.oz-tekk .oz-kart ul{grid-column:2;grid-row:1/span 5;margin:0;align-self:center;padding:18px 22px;border-radius:12px;background:#F4F6FA}.oz-tekk .oz-kart li{font-size:17px;margin-top:9px}.oz-tekk .oz-kart li:first-child{margin-top:0}',
    /* son tekrar */
    '.oz-kb .oz-govde{margin-top:20px}.oz-tekrar{display:grid;gap:14px}',
    '.oz-tk{background:#fff;border-radius:14px;border-top:6px solid var(--kir);padding:14px 18px;box-shadow:0 1px 3px rgba(30,42,74,.07);font-size:14.5px;line-height:1.45}',
    '.oz-tk h4{font-size:17.5px;font-weight:800;margin-bottom:6px}.oz-tk .oz-tr{font-size:12.5px}',
    '.oz-r-koyu{background:var(--lac);color:#fff;border-top-color:var(--lac)}.oz-r-koyu h4{color:var(--sar)}.oz-r-koyu .oz-tr{color:#8FE0CB}',
    /* kapak */
    '.oz-kapak{background:var(--lac);color:#fff;padding:84px 88px 40px}.oz-kapak-ic{max-width:860px}',
    '.oz-k-ust{color:var(--sar);font-size:17px;font-weight:800;letter-spacing:.16em}',
    '.oz-kapak h1{margin-top:26px;font-size:58px;line-height:1.08;font-weight:800;letter-spacing:-.03em}.oz-k-tr{margin-top:12px;color:var(--sar);font-size:44px;line-height:1.12;font-weight:800;letter-spacing:-.025em}',
    '.oz-k-alt{margin-top:26px;font-size:22px;color:#DCE2EE}.oz-k-not{margin-top:10px;font-size:20px;color:#8FE0CB}',
    '.oz-k-simge{position:absolute;right:96px;top:110px;font-size:150px;line-height:1}',
    '.oz-k-efs{position:absolute;left:88px;bottom:68px;display:flex;gap:16px}.oz-k-efs span{padding:11px 16px;border-radius:10px;background:rgba(255,255,255,.1);font-size:15px}',
    '.oz-k-kaynak{position:absolute;left:88px;bottom:30px;font-size:13px;color:#98A2B8}',
    '.oz-sayfa{position:absolute;right:30px;bottom:20px;font-size:13px;color:#7A8296}.oz-kapak .oz-sayfa{display:none}'
  ].join('\n');

  var SAYFA_CSS = '@page{size:' + GEN + 'px ' + YUK + 'px;margin:0}html,body{margin:0;padding:0;background:#fff}.oz-s{break-after:page;page-break-after:always}.oz-s:last-child{break-after:auto;page-break-after:auto}';

  /* Taşan slayt: gövde zoom'la küçülür (1 → 0.7). Yarısı boş kalan slayt en çok 1.5'e
     büyür (alttan 48px pay bırakarak): az içerikli slayt da sayfayı doldurur.
     Ölçüm için slayt çizilmiş olmalı (display:none olmamalı). */
  var K_EN_AZ = 0.7, K_EN_COK = 1.5, PAY = 48;
  function bosluk(s) { var g = s.querySelector('.oz-govde'); return s.clientHeight - 40 - (g.getBoundingClientRect().bottom - s.getBoundingClientRect().top); }
  function sigdir(kok) {
    Array.prototype.forEach.call(kok.querySelectorAll('.oz-s'), function (s) {
      var g = s.querySelector('.oz-govde'); if (!g) return;
      var k = 1, kur = function (v) { k = Math.round(v * 100) / 100; s.style.setProperty('--k', String(k)); };
      s.style.removeProperty('--k');
      while (s.scrollHeight > s.clientHeight + 1 && k > K_EN_AZ) kur(k - 0.05);
      if (k === 1) {
        while (k < K_EN_COK && bosluk(s) > PAY + 60) { kur(k + 0.05); if (bosluk(s) < PAY || s.scrollHeight > s.clientHeight + 1) { kur(k - 0.05); break; } }
      }
      if (k === 1) s.style.removeProperty('--k');
    });
  }

  /* ---------------- A4 DERS NOTU (26.12.2026) ----------------
     Eski "Klasik A4" özet kartının düz dökümüydü (tasarımsız, kartın yanlış sayılarıyla). Bu belge
     aynı zengin desteden kurulur: slayt gövdeleri A4 stiliyle alt alta akar, sayfaya ölçülerek bölünür. */
  var A4G = 794, A4Y = 1123, A4UST = 78, A4ALT = 64;
  var A4_CSS = [
    '.oz-s.oza{width:794px;height:1123px;padding:0;background:#fff}.oza-ic{position:absolute;left:52px;right:52px;top:78px}.oza-ust{position:absolute;left:52px;right:52px;top:30px;display:flex;justify-content:space-between;gap:20px;padding-bottom:9px;border-bottom:2px solid var(--lac);font-size:11.5px;font-weight:700;color:#5B6478}.oza-ust b{color:var(--lac)}',
    '.oza-alt{position:absolute;left:52px;right:52px;bottom:24px;display:flex;justify-content:space-between;font-size:10.5px;color:#7A8296}',
    '.oza-kapak{margin:-78px -52px 26px;padding:52px 52px 34px;background:var(--lac);color:#fff}.oza-kapak h1{margin-top:12px;font-size:36px;line-height:1.12;font-weight:800;letter-spacing:-.025em}.oza-kapak .k1{font-size:12px;font-weight:800;letter-spacing:.14em;color:var(--sar)}.oza-kapak .k2{margin-top:7px;font-size:19px;font-weight:600;color:var(--sar)}.oza-kapak .k3{margin-top:14px;font-size:13px;color:#C9D1E3}',
    '.oza-konu{display:flex;align-items:baseline;gap:12px;margin:4px 0 14px;padding:11px 18px;border-radius:10px;background:var(--lac);color:#fff;font-size:20px;font-weight:800;letter-spacing:-.01em}.oza-konu small{font-size:12px;font-weight:700;color:var(--sar);white-space:nowrap}',
    '.oza-bas{margin-bottom:10px}.oza-bas h2{font-size:18.5px;line-height:1.25;font-weight:800;letter-spacing:-.01em}.oza-bas h2 small{font-size:11px;font-weight:600;color:#7A8296;margin-left:6px}.oza-bas .oz-tr{font-size:13px;margin-top:2px}.oza-b{padding-bottom:10px}.oza .oz-kaynak{display:none}.oza-son{padding-bottom:26px}',
    '.oza .oz-tr{font-size:12px;margin-top:4px}.oza .oz-kart,.oza .oz-hk,.oza .oz-adim,.oza .oz-tablo,.oza .oz-yan,.oza .oz-sorular li,.oza .oz-vurgular li,.oza .oz-lm,.oza .oz-formul-k,.oza .oz-adimlar li,.oza .oz-tk,.oza .oz-olay-k,.oza .oz-alis li,.oza .oz-cevap li,.oza .oz-ornek{box-shadow:0 0 0 1px #E1E5ED}',
    '.oza .oz-kartlar{grid-template-columns:1fr 1fr!important;gap:12px}.oza .oz-kart{padding:13px 16px 14px;border-top-width:4px;border-radius:10px}.oza .oz-kart:last-child:nth-child(odd){grid-column:1/-1}.oza .oz-kart h3{font-size:15.5px}.oza .oz-m,.oza .oz-kart li{font-size:13.5px;line-height:1.5}.oza .oz-rozet{font-size:11px;margin-top:5px}',
    '.oza .oz-ornek{padding:13px 18px;border-radius:10px;font-size:13.5px;line-height:1.6}.oza .oz-ornek-kisa{margin-top:0}.oza .oz-not{margin-top:0;padding:11px 16px;border-radius:10px;font-size:13.5px;gap:12px}.oza .oz-not-s{font-size:22px}.oza .oz-not .oz-tr{font-size:12px}',
    '.oza .oz-harita{grid-template-columns:1fr 1fr!important;gap:10px}.oza .oz-hk{padding:11px 14px;border-radius:10px;font-size:14px;border-top-width:3px}.oza .oz-hk-s{font-size:19px}.oza .oz-hk-no{width:23px;height:23px;font-size:12px}',
    '.oza .oz-surec{flex-direction:column;gap:4px}.oza .oz-ok{transform:rotate(90deg);font-size:15px;line-height:1}.oza .oz-adim{border-radius:10px;border-top:0;border-left:4px solid #CBD2DF;padding:10px 15px;font-size:13.5px}.oza .oz-vurgu{border-left-color:var(--kir)}.oza .oz-adim h4{font-size:14.5px;margin-bottom:3px}',
    '.oza .oz-tablo{font-size:13px;border-radius:10px}.oza .oz-tablo th{padding:8px 13px}.oza .oz-tablo td,.oza .oz-hata td{padding:8px 13px}.oza .oz-tablo small.oz-tr{font-size:11.5px}',
    '.oza .oz-ornek-izgara.oz-iki{grid-template-columns:1fr;gap:12px}.oza .oz-yan{padding:12px 16px;border-top-width:4px;border-radius:10px;font-size:13px}.oza .oz-yan h4{font-size:14.5px;margin-bottom:5px}.oza .oz-yan p+p{margin-top:4px}.oza .oz-ek{padding:11px 16px;border-radius:10px;font-size:13px}.oza .oz-yan-k{gap:10px}',
    '.oza .oz-sorular,.oza .oz-vurgular,.oza .oz-cevap{grid-template-columns:1fr!important;gap:9px}.oza .oz-sorular li,.oza .oz-vurgular li,.oza .oz-alis li,.oza .oz-cevap li{padding:10px 15px;border-left-width:4px;border-radius:10px;gap:12px}.oza .oz-soru,.oza .oz-vm{font-size:14px}.oza .oz-ipucu{font-size:12px;margin-top:4px}.oza .oz-sorular .oz-no,.oza .oz-vurgular .oz-no,.oza .oz-alis .oz-no,.oza .oz-cevap .oz-no{width:24px;height:24px;font-size:12px}',
    '.oza .oz-liste{grid-template-columns:1fr 1fr!important;gap:10px}.oza .oz-lm{padding:10px 14px;border-top-width:3px;border-radius:10px;font-size:13px}.oza .oz-lm b{font-size:14.5px;margin:3px 0 2px}.oza .oz-lm-no{width:21px;height:21px;font-size:11px}',
    '.oza .oz-formul-k{padding:13px 16px;border-radius:10px}.oza .oz-f-ad{font-size:12.5px}.oza .oz-f{font-size:24px;margin-top:3px}.oza .oz-f-uzun{font-size:16.5px}.oza .oz-f-izgara{grid-template-columns:1fr;gap:11px;margin-top:0}.oza .oz-f-sem{font-size:13.5px;width:120px}.oza .oz-f-izgara .oz-yan-k{grid-template-columns:1fr}',
    '.oza .oz-soru-satir{font-size:14.5px;margin-bottom:0}.oza .oz-cozum{grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:12px}.oza .oz-sayi{font-size:14.5px}.oza .oz-adimlar{gap:7px}.oza .oz-adimlar li{padding:8px 13px;border-radius:9px;font-size:13px}.oza .oz-sonuc{margin-top:0;padding:11px 16px;border-radius:10px;font-size:14px}.oza .oz-sonuc-et{font-size:20px}.oza .oz-kontrol{font-size:11px;background:#fff}',
    '.oza .oz-olay{gap:11px}.oza .oz-olay-k{padding:12px 16px;border-radius:10px;border-top-width:4px;font-size:13.5px}.oza .oz-olay-k h4{font-size:14.5px;margin-bottom:4px}.oza .oz-alan{height:93px;margin-top:6px}.oza .oz-alis-not{margin-top:0!important;font-size:11.5px}.oza .oz-cevap li{font-size:13.5px}',
    '.oza .oz-tekrar{grid-template-columns:1fr 1fr!important;gap:10px}.oza .oz-tk{padding:11px 15px;border-radius:10px;border-top-width:4px;font-size:13px}.oza .oz-tk h4{font-size:14.5px;margin-bottom:3px}.oza .oz-tk .oz-tr{font-size:11.5px}'
  ].join('\n');
  /* Uzun listeler madde madde, kart ızgaraları ikişerli satır satır bölünebilir: sayfa altı boş kalmasın */
  function a4Parcala(c) {
    var k = c.className || '', al = function (n) { var o = [], l = Array.prototype.slice.call(c.children); for (var i = 0; i < l.length; i += n) { var y = c.cloneNode(false); l.slice(i, i + n).forEach(function (x) { y.appendChild(x.cloneNode(true)); }); o.push(y.outerHTML); } return o; };
    if (/oz-(vurgular|sorular|cevap|alis)\b/.test(k) && c.tagName === 'OL') return al(1);
    if (/oz-(kartlar|harita|liste|olay|tekrar)\b/.test(k)) return al(2);
    if (/oz-(f-izgara|ornek-izgara)\b/.test(k)) { var o = []; Array.prototype.forEach.call(c.children, function (x) { if (/oz-yan-k/.test(x.className)) Array.prototype.forEach.call(x.children, function (y) { o.push(y.outerHTML); }); else o.push(x.outerHTML); }); return o; }
    return [c.outerHTML];
  }
  /* deste → A4 blokları; bas: başlık bloğu (bir sonrakinden ayrılmaz), son: konu sonu boşluğu */
  function a4Bloklari(d) {
    var iki = d.ikidil, o = [], sonBolum = '';
    o.push({ h: '<div class="oza-kapak"><p class="k1">' + esc(buyuk([d.ders, iki ? 'Study Notes' : ''].filter(Boolean).join(' · '), iki ? '' : 'Ders Notu')) + '</p><h1>' + yaz(d.baslik) + '</h1>' + (iki && d.baslik_tr ? '<p class="k2">' + yaz(d.baslik_tr) + '</p>' : '') + '<p class="k3">' + esc([d.alt, d.kaynak ? 'Kaynak: ' + d.kaynak : '', '⭐ sayısı tahmini sınav önemidir'].filter(Boolean).join(' · ')) + '</p></div>' });
    d.slaytlar.forEach(function (s) {
      if (s.bolum && s.bolum !== sonBolum) { var p = s.bolum.split(' · '); o.push({ h: '<div class="oza-konu">' + (p.length > 1 ? '<small>' + esc(p[0]) + '</small>' : '') + '<span>' + yaz(p.length > 1 ? p.slice(1).join(' · ') : s.bolum) + '</span></div>', bas: 1 }); }
      sonBolum = s.bolum || '';
      o.push({ h: '<div class="oza-bas"><h2>' + yaz(s.baslik) + yildiz(s.yildiz) + (s.kaynak ? '<small>' + esc(s.kaynak) + '</small>' : '') + '</h2>' + tr(s.baslik_tr, iki) + '</div>', bas: 1 });
      var kap = D.createElement('div'); kap.innerHTML = GOVDE[s.tur](s, iki) + notHtml(s.not, iki);
      var parca = []; Array.prototype.forEach.call(kap.children, function (c) { parca = parca.concat(a4Parcala(c)); });
      parca.forEach(function (c, i) { o.push({ h: '<div class="oza-b' + (i === parca.length - 1 ? ' oza-son' : '') + '">' + c + '</div>', bas: s.tur === 'formul' && !i && parca.length > 1 ? 1 : 0 }); });
    });
    return o;
  }
  /* Blokların boyunu ölçer, sayfalara dağıtır. Bir sayfadan uzun tek blok küçültülür (zoom). */
  function a4Dagit(boylar, baslar, sinir) {
    var sayfalar = [[]], dolu = 0;
    for (var i = 0; i < boylar.length; i++) {
      var g = 0, j = i; while (baslar[j] && j < boylar.length - 1) g += boylar[j++]; g += boylar[j];
      if (dolu && dolu + Math.min(g, sinir) > sinir) { sayfalar.push([]); dolu = 0; }
      for (; i < j; i++) { sayfalar[sayfalar.length - 1].push(i); dolu += boylar[i]; }
      sayfalar[sayfalar.length - 1].push(i); dolu += boylar[i];
    }
    return sayfalar;
  }
  function a4Html(d) {
    d = normalize(d); stilKur();
    var bl = a4Bloklari(d), sinir = A4Y - A4UST - A4ALT, olc = D.createElement('div');
    olc.style.cssText = 'position:fixed;left:-20000px;top:0'; olc.innerHTML = '<section class="oz-s oza" style="height:auto;overflow:visible"><div class="oza-ic" style="position:static;width:690px;margin:0 52px">' + bl.map(function (b) { return '<div style="display:flow-root">' + b.h + '</div>'; }).join('') + '</div></section>';
    D.body.appendChild(olc);
    var boy = Array.prototype.map.call(olc.querySelectorAll('.oza-ic > div'), function (x, i) { return i ? x.getBoundingClientRect().height : x.firstChild.getBoundingClientRect().height + 26 - A4UST; }); olc.remove();
    bl.forEach(function (b, i) { if (boy[i] > sinir - 90) { var z = Math.max(0.6, (sinir - 90) / boy[i]); b.h = '<div style="zoom:' + z.toFixed(2) + '">' + b.h + '</div>'; boy[i] *= z; } });
    var sy = a4Dagit(boy, bl.map(function (b) { return !!b.bas; }), sinir);
    return sy.map(function (s, n) {
      return '<section class="oz-s oza" data-no="' + (n + 1) + '">' + (n ? '<div class="oza-ust"><b>' + yaz(d.baslik) + '</b><span>' + esc(d.ders) + '</span></div>' : '') + '<div class="oza-ic">' + s.map(function (i) { return bl[i].h; }).join('') + '</div><div class="oza-alt"><span>Acadex</span><span>' + (n + 1) + ' / ' + sy.length + '</span></div></section>';
    }).join('');
  }

  /* ---------------- PDF: tarayıcıda üretim ----------------
     Sunucudaki Cloudflare ayarı yoksa (501) eskiden yazdır penceresi açılıyordu; öğrenci dosyayı indiremeyip
     "Klasik A4"e basıyordu. Artık sayfalar tarayıcıda çizilir (SVG foreignObject → tuval → jsPDF); aranabilsin
     diye görünmez metin katmanı eklenir. Tuval engellenirse yazdır penceresi yine son çare. */
  var fontCss = null;
  function gomuluFont() {
    if (fontCss) return fontCss;
    fontCss = fetch('https://fonts.googleapis.com/css2?family=Inter:wght@400..800&display=swap').then(function (r) { if (!r.ok) throw new Error('font'); return r.text(); }).then(function (t) {
      var b = (t.match(/\/\* (?:latin|latin-ext) \*\/\s*@font-face\s*\{[^}]+\}/g) || []);
      return Promise.all(b.map(function (x) { var u = x.match(/url\((https:[^)]+)\)/)[1]; return fetch(u).then(function (r) { return r.blob(); }).then(function (bl) { return new Promise(function (ok, no) { var f = new FileReader(); f.onload = function () { ok(x.replace(u, f.result)); }; f.onerror = no; f.readAsDataURL(bl); }); }); }));
    }).then(function (l) { return l.join('\n'); }).catch(function (e) { fontCss = null; console.warn('PDF yazı tipi gömülemedi:', e && e.message); return ''; });
    return fontCss;
  }
  function sayfaCiz(el, g, y, olcek, css) {
    var x = new XMLSerializer().serializeToString(el);
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + g * olcek + '" height="' + y * olcek + '" viewBox="0 0 ' + g + ' ' + y + '"><foreignObject width="' + g + '" height="' + y + '"><div xmlns="http://www.w3.org/1999/xhtml"><style>' + esc(css) + '</style>' + x + '</div></foreignObject></svg>';
    var im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return im.decode().then(function () { var c = D.createElement('canvas'); c.width = Math.round(g * olcek); c.height = Math.round(y * olcek); var k = c.getContext('2d'); k.fillStyle = '#fff'; k.fillRect(0, 0, c.width, c.height); k.drawImage(im, 0, 0, c.width, c.height); return c; });
  }
  /* Görünür metin satırları: sayfa içi konum + yükseklik (görünmez katman için) */
  function metinSatirlari(el) {
    var o = [], kutu = el.getBoundingClientRect(), w = D.createTreeWalker(el, NodeFilter.SHOW_TEXT), n, r = D.createRange();
    while ((n = w.nextNode())) {
      var m, re = /\S+/g, son = null;
      while ((m = re.exec(n.nodeValue))) {
        r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); var q = r.getClientRects()[0]; if (!q || !q.width) continue;
        var t = m[0].replace(/[^\u0020-\u024F\u0370-\u03FF\u2000-\u22FF₺]/g, ''); if (!t) continue;
        if (son && Math.abs(son.t - q.top) < 3) { son.m += ' ' + t; son.g = q.right - kutu.left - son.x; } else o.push(son = { m: t, t: q.top, x: q.left - kutu.left, y: q.bottom - kutu.top, h: q.height, g: q.width });
      }
    }
    return o;
  }
  function tarayiciPdf(kap, g, y, ad, durum) {
    var sayfa = Array.prototype.slice.call(kap.querySelectorAll('.oz-s')), olcek = g > y ? 1.75 : 2.2;
    var yukle = W.jspdf ? Promise.resolve() : (W.loadScript ? W.loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js') : Promise.reject(new Error('jspdf yok')));
    return Promise.all([gomuluFont(), yukle]).then(function (v) {
      var css = v[0] + '\n' + CSS + '\n' + A4_CSS, doc = new W.jspdf.jsPDF({ unit: 'px', hotfixes: ['px_scaling'], format: [g, y], orientation: g > y ? 'landscape' : 'portrait', compress: true });
      doc.setProperties({ title: ad, creator: 'Acadex' });
      return (typeof loadPdfUnicodeFont === 'function' ? loadPdfUnicodeFont(doc) : Promise.resolve(false)).then(function (yazi) {
        /* Gömülü yazı tipi ilk çizimlere yetişmiyor (kapakta "ş/ı" ve emoji taşıyan satırlar boş kalıyordu):
           ilk sayfa, art arda iki çizim aynı çıkana kadar küçük boyda ısıtılır */
        var isit = function (kalan, onceki) {
          return sayfaCiz(sayfa[0], g, y, 0.5, css).then(function (c) { var v = c.toDataURL('image/png'); if (!kalan || (kalan < 7 && v === onceki)) return; return new Promise(function (r) { setTimeout(r, 180); }).then(function () { return isit(kalan - 1, v); }); });
        };
        var i = 0, sira = function () {
          if (i >= sayfa.length) return doc;
          var el = sayfa[i]; if (durum) durum('PDF hazırlanıyor… ' + (i + 1) + '/' + sayfa.length);
          return sayfaCiz(el, g, y, olcek, css).then(function (c) {
            if (i) doc.addPage([g, y], g > y ? 'landscape' : 'portrait');
            doc.addImage(c.toDataURL('image/jpeg', 0.85), 'JPEG', 0, 0, g, y, undefined, 'FAST'); c.width = c.height = 0;
            if (yazi) metinSatirlari(el).forEach(function (s) { doc.setFontSize(Math.max(4, s.h * 0.55)); var e = doc.getTextWidth(s.m); doc.text(s.m, s.x, s.y - s.h * 0.24, { renderingMode: 'invisible', horizontalScale: e ? Math.min(1.6, s.g / e) : 1 }); });
            i++; return new Promise(function (r) { setTimeout(r, 0); }).then(sira);
          });
        };
        return isit(8, '').then(sira);
      });
    }).then(function (doc) { return doc.output('blob'); });
  }

  function stilKur() {
    if (!D.getElementById('oz-slayt-font')) { var l = D.createElement('link'); l.id = 'oz-slayt-font'; l.rel = 'stylesheet'; l.href = FONT_URL; D.head.appendChild(l); }
    if (!D.getElementById('oz-slayt-css')) { var st = D.createElement('style'); st.id = 'oz-slayt-css'; st.textContent = CSS + '\n' + A4_CSS + '\n' + GORUNTU_CSS; D.head.appendChild(st); }
  }

  /* Ekran dışında çizer, fontları bekler, sığdırır: hem görüntüleyici hem PDF bunu kullanır. */
  function cizVeSigdir(deste, a4) {
    stilKur();
    var kap = D.createElement('div');
    kap.setAttribute('aria-hidden', 'true');
    kap.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + GEN + 'px;pointer-events:none';
    if (!a4) kap.innerHTML = desteHtml(deste);
    D.body.appendChild(kap);
    var fonts = D.fonts && D.fonts.ready ? D.fonts.ready : Promise.resolve();
    return Promise.race([fonts, new Promise(function (r) { setTimeout(r, 2500); })]).then(function () { if (a4) kap.innerHTML = a4Html(deste); else sigdir(kap); return kap; });
  }

  function pdfBelgesi(govdeHtml, baslik, yazdir, a4) {
    return '<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>' + esc(baslik) + '</title>' +
      '<link rel="stylesheet" href="' + FONT_URL + '"><style>' + CSS + '\n' + (a4 ? A4_CSS + '\n' + SAYFA_CSS.replace(GEN + 'px ' + YUK + 'px', A4G + 'px ' + A4Y + 'px') : SAYFA_CSS) + '</style></head><body>' + govdeHtml +
      (yazdir ? '<script>window.onload=function(){(document.fonts?document.fonts.ready:Promise.resolve()).then(function(){setTimeout(function(){window.print()},300)})}<\/script>' : '') +
      '</body></html>';
  }

  /* ---------------- sunucu ---------------- */
  function ucNokta() { return (typeof SUPABASE_URL !== 'undefined' ? SUPABASE_URL : '') + '/functions/v1/ozet-slayt'; }
  function oturumBasligi() {
    var c = typeof supabaseClient !== 'undefined' ? supabaseClient : null;
    if (!c) return Promise.resolve({});
    return c.auth.getSession().then(function (r) {
      var t = r && r.data && r.data.session && r.data.session.access_token;
      var h = { 'Content-Type': 'application/json' };
      if (t) h.Authorization = 'Bearer ' + t;
      if (typeof SUPABASE_ANON_KEY !== 'undefined') h.apikey = SUPABASE_ANON_KEY;
      return h;
    });
  }
  function istek(govde) {
    return oturumBasligi().then(function (h) { return fetch(ucNokta(), { method: 'POST', headers: h, body: JSON.stringify(govde) }); });
  }
  function istekJson(govde) {
    return istek(govde).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.ok) return j;
        var e = new Error(j.mesaj || j.error || ('Slaytlar hazırlanamadı (' + r.status + ')')); e.durum = r.status; e.eski = !!j.eski || r.status === 400; throw e;
      });
    });
  }
  function dur(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  /* Konular ağırlığına göre sıralı gruplara bölünür (Tam: en çok 4, Hızlı: en çok 2 istek). */
  function grupla(agirlik, enCok) {
    var n = agirlik.length, g = Math.min(enCok, Math.max(1, Math.ceil(n / 2))), kalan = agirlik.reduce(function (t, x) { return t + x; }, 0), o = [], i = 0;
    for (var j = 0; j < g; j++) {
      var hedef = kalan / (g - j), t = 0, b = [];
      while (i < n && (n - i > g - j - 1) && (!b.length || t + agirlik[i] / 2 <= hedef)) { t += agirlik[i]; b.push(i++); }
      kalan -= t; o.push(b);
    }
    while (i < n) o[o.length - 1].push(i++);
    return o.filter(function (b) { return b.length; });
  }
  /* ZENGİN DESTE (26.12.2026): plan → bölümler (ikişer ikişer) → bitir. Bir bölüm düşerse bir kez
     yeniden denenir; yine olmazsa o konuların bilgileri "eksik" olarak bitir adımında tamamlanır. */
  function zenginGetir(kart, uzunluk, yenile, bildir) {
    var ort = { kartId: kart.id, uzunluk: uzunluk };
    var gonder = function (ek) { return istekJson(Object.assign({}, ort, ek)); };
    bildir('Ders dosyası, görselleri ve özet okunuyor…', 0.08);
    return gonder({ islem: 'plan', yenile: !!yenile }).then(function (p) {
      if (p.deste) return p;
      var gruplar = grupla(p.agirlik, uzunluk === 'hizli' ? 2 : 4), biten = 0, slaytlar = [], sira = 0, dusen = 0;
      var yaz_ = function () { bildir(p.konular.length + ' konu bulundu, slaytlar yazılıyor… ' + biten + '/' + gruplar.length, 0.3 + 0.5 * biten / gruplar.length); };
      yaz_();
      var isci = function () {
        if (sira >= gruplar.length) return Promise.resolve();
        var g = gruplar[sira++], dene = function () { return gonder({ islem: 'bolum', plan: p.plan, bilet: p.bilet, konular: g }); };
        return dene().catch(function () { return dur(7000).then(dene); }).then(function (r) { slaytlar = slaytlar.concat(r.slaytlar || []); }, function (e) { dusen++; console.warn('Slayt bölümü üretilemedi:', e && e.message); })
          .then(function () { biten++; yaz_(); return isci(); });
      };
      return Promise.all([isci(), isci()]).then(function () {
        if (dusen === gruplar.length) { var e = new Error('Slaytlar şu an hazırlanamadı.'); e.eski = true; throw e; }
        bildir('Eksikler tamamlanıyor, sayılar yeniden hesaplanıyor…', 0.88);
        var bitir = function () { return gonder({ islem: 'bitir', plan: p.plan, bilet: p.bilet, slaytlar: slaytlar }); };
        return bitir().catch(function (e) { if (e.eski || e.durum === 409) throw e; return dur(5000).then(bitir); });
      });
    }).then(function (j) {
      kart.slayt = { surum: 2, uzunluk: uzunluk, deste: j.deste, uretildi: j.uretildi, model: j.model, diger: digerSakla(kart.slayt, uzunluk) };
      return j.deste;
    });
  }
  function digerSakla(s, uz) { var l = [s, s && s.diger]; for (var i = 0; i < l.length; i++) if (l[i] && l[i].surum === 2 && l[i].uzunluk !== uz) return { surum: 2, uzunluk: l[i].uzunluk, deste: l[i].deste, uretildi: l[i].uretildi, model: l[i].model }; return null; }
  function hazirDeste(s, uz) { var l = [s, s && s.diger]; for (var i = 0; i < l.length; i++) if (l[i] && l[i].surum === 2 && l[i].uzunluk === uz && l[i].deste) return l[i].deste; return null; }
  function desteGetir(kart, yenile) {
    return istek({ islem: 'uret', kartId: kart.id, yenile: !!yenile }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok || !j.deste) { var e = new Error(j.mesaj || j.error || ('Slaytlar hazırlanamadı (' + r.status + ')')); e.durum = r.status; throw e; }
        kart.slayt = { deste: j.deste, uretildi: j.uretildi, model: j.model };
        return j.deste;
      });
    });
  }

  function dosyaAdi(kart, deste, a4) {
    var ad = (typeof axDocTitle === 'function' && kart.documentFileName ? axDocTitle(kart.documentFileName) : '') || deste.baslik || 'Acadex';
    return String(ad).replace(/[\\/:*?"<>|]+/g, '-').trim().slice(0, 80) + (a4 ? ' - Ders Notu.pdf' : ' - Çalışma Slaytları.pdf');
  }
  function indir(blob, ad) {
    var a = D.createElement('a'); a.href = URL.createObjectURL(blob); a.download = ad; D.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  function yazdirPenceresi(govdeHtml, baslik, a4) {
    var w = W.open('', '_blank');
    if (!w) return false;
    w.document.open(); w.document.write(pdfBelgesi(govdeHtml, baslik, true, a4)); w.document.close();
    return true;
  }

  /* PDF sırası: sunucu (vektör; ayar yoksa bu oturumda bir daha sorulmaz) → tarayıcıda üretim → yazdır penceresi.
     Döner: 'sunucu' | 'tarayici' | 'yazdir' | 'engel' */
  var sunucuPdfYok = false;
  function pdfIndir(kart, deste, durum, a4) {
    return cizVeSigdir(deste, a4).then(function (kap) {
      var govde = kap.innerHTML, baslik = dosyaAdi(kart, deste, a4).replace(/\.pdf$/, ''), g = a4 ? A4G : GEN, y = a4 ? A4Y : YUK;
      if (durum) durum('PDF hazırlanıyor…');
      var sunucu = sunucuPdfYok ? Promise.reject(new Error('ayar yok')) : istek({ islem: 'pdf', kartId: kart.id, html: pdfBelgesi(govde, baslik, false, a4) }).then(function (r) {
        var ct = r.headers.get('Content-Type') || '';
        if (r.ok && /pdf/i.test(ct)) return r.blob().then(function (b) { indir(b, baslik + '.pdf'); return 'sunucu'; });
        if (r.status === 501) sunucuPdfYok = true;
        throw new Error('pdf ' + r.status);
      });
      return sunucu.catch(function () {
        return tarayiciPdf(kap, g, y, baslik, durum).then(function (b) { indir(b, baslik + '.pdf'); return 'tarayici'; });
      }).catch(function (e) {
        console.warn('PDF tarayıcıda üretilemedi, yazdır penceresine geçiliyor:', e && e.message);
        return yazdirPenceresi(govde, baslik, a4) ? 'yazdir' : 'engel';
      }).then(function (yol) { kap.remove(); return yol; });
    });
  }

  /* ---------------- görüntüleyici ---------------- */
  var GORUNTU_CSS = [
    '.ozv{position:fixed;inset:0;z-index:100000;background:rgba(14,20,38,.94);display:flex;flex-direction:column;color:#fff;font-family:Inter,system-ui,sans-serif}',
    '.ozv-ust{display:flex;align-items:center;gap:10px;padding:12px 16px;flex-wrap:wrap}.ozv-ad{flex:1;min-width:160px;font-weight:700;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.ozv button{font:inherit;font-size:14px;font-weight:600;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.08);color:#fff;border-radius:10px;padding:8px 14px;cursor:pointer}',
    '.ozv button:hover{background:rgba(255,255,255,.16)}.ozv button[disabled]{opacity:.5;cursor:default}.ozv .ozv-ana{background:#F0B43C;border-color:#F0B43C;color:#1E2A4A}',
    '.ozv-uz{display:inline-flex;padding:3px;border-radius:12px;background:rgba(255,255,255,.08)}.ozv .ozv-uz button{border:0;background:none;padding:6px 12px;border-radius:9px}.ozv .ozv-uz button[aria-pressed=true]{background:#fff;color:#1E2A4A}',
    '.ozv-bekle p{max-width:520px}.ozv-bekle small{display:block;color:#C9D1E3;margin-top:10px}.ozv-cizgi{display:block;height:8px;margin:18px auto 0;width:min(360px,80vw);border-radius:99px;background:rgba(255,255,255,.14);overflow:hidden}.ozv-cizgi i{display:block;height:100%;border-radius:99px;background:#F0B43C;transition:width .5s}',
    '.ozv-sahne{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:6px 16px;overflow:hidden}',
    '.ozv-olcek{width:1280px;height:720px;flex:none;transform-origin:center center;box-shadow:0 18px 60px rgba(0,0,0,.45);border-radius:6px;overflow:hidden}',
    '.ozv-olcek .oz-s{display:none}.ozv-olcek .oz-s.ozv-on{display:block}',
    '.ozv-alt{display:flex;align-items:center;justify-content:center;gap:14px;padding:10px 16px 16px}.ozv-say{min-width:70px;text-align:center;font-variant-numeric:tabular-nums}',
    '.ozv-bekle{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:24px;font-size:16px;line-height:1.5}',
    '.ozv-don{width:42px;height:42px;border-radius:50%;border:4px solid rgba(255,255,255,.2);border-top-color:#F0B43C;animation:ozvDon 1s linear infinite}',
    '@keyframes ozvDon{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.ozv-don{animation:none}}',
    '.ozv-bilgi{font-size:13px;color:#C9D1E3;padding:0 16px 6px;text-align:center}'
  ].join('\n');

  var acik = null;

  function ac(kart, secenek) {
    secenek = secenek || {};
    if (!kart || !kart.id) { if (typeof showDashboardAlert === 'function') showDashboardAlert('error', 'Önce bir özet aç.'); return; }
    stilKur();
    if (acik) kapat();
    var kok = D.createElement('div');
    kok.className = 'ozv'; kok.setAttribute('role', 'dialog'); kok.setAttribute('aria-modal', 'true'); kok.setAttribute('aria-label', 'Çalışma slaytları');
    kok.innerHTML = '<div class="ozv-ust"><span class="ozv-ad">Akıllı Çalışma Slaytları</span>' +
      '<span class="ozv-uz" role="group" aria-label="Uzunluk"><button type="button" data-ozv-uz="tam" aria-pressed="true">Tam çalışma</button><button type="button" data-ozv-uz="hizli" aria-pressed="false">Hızlı tekrar</button></span>' +
      '<button type="button" class="ozv-ana" data-ozv-pdf disabled>Slayt PDF</button><button type="button" class="ozv-ana" data-ozv-a4 disabled>A4 ders notu</button>' +
      '<button type="button" data-ozv-yenile disabled>Yeniden üret</button><button type="button" data-ozv-kapat aria-label="Kapat">✕</button></div>' +
      '<div class="ozv-bekle"><div class="ozv-don"></div><p data-ozv-msj>Slaytlar hazırlanıyor…</p></div>';
    D.body.appendChild(kok);
    acik = { kok: kok, kart: kart, i: 0, n: 0 };
    var b = function (s) { return kok.querySelector(s); };
    b('[data-ozv-kapat]').onclick = kapat;
    b('[data-ozv-a4]').onclick = function () { pdf(true); };
    b('[data-ozv-yenile]').onclick = function () { yukle(true); };
    b('[data-ozv-pdf]').onclick = function () { pdf(); };
    D.addEventListener('keydown', tus);
    W.addEventListener('resize', olcekle);

    var uzunluk = 'tam', no = 0;
    try { if (localStorage.getItem('acadex.ozet.uzunluk') === 'hizli') uzunluk = 'hizli'; } catch (e) { /* depo kapalı */ }
    var uzYaz = function () { Array.prototype.forEach.call(kok.querySelectorAll('[data-ozv-uz]'), function (d) { d.setAttribute('aria-pressed', String(d.getAttribute('data-ozv-uz') === uzunluk)); }); };
    Array.prototype.forEach.call(kok.querySelectorAll('[data-ozv-uz]'), function (d) {
      d.onclick = function () { var u = d.getAttribute('data-ozv-uz'); if (u === uzunluk || d.disabled) return; uzunluk = u; try { localStorage.setItem('acadex.ozet.uzunluk', u); } catch (e) { /* depo kapalı */ } uzYaz(); yukle(false); };
    });
    uzYaz();
    /* zengin üretim olmazsa: varsa eldeki deste, yoksa eski tek istekli yol */
    function getir(yenile, bildir) {
      var h = !yenile && hazirDeste(kart.slayt, uzunluk);
      if (h) return Promise.resolve(h);
      return zenginGetir(kart, uzunluk, yenile, bildir).catch(function (e) {
        if (!e.eski) throw e;
        console.warn('Zengin slayt üretilemedi, yedek yola geçiliyor:', e.message);
        if (kart.slayt && kart.slayt.deste) { acikNot('Yeni sürüm şu an hazırlanamadı; önceki slaytların açıldı.'); return kart.slayt.deste; }
        bildir('Kısa sürüm hazırlanıyor…', 0.5);
        return desteGetir(kart, false);
      });
    }
    function acikNot(m) { if (acik && acik.kok === kok) acik.uyari = m; }
    function yukle(yenile) {
      var bu = ++no; if (acik) acik.uyari = '';
      bekle('Slaytlar hazırlanıyor…');
      getir(yenile, function (m, o) {
        if (!acik || acik.kok !== kok || bu !== no) return;
        bekle(esc(m) + '<span class="ozv-cizgi"><i style="width:' + Math.round(o * 100) + '%"></i></span><small>' + (uzunluk === 'tam' ? 'İlk hazırlık 1-4 dakika sürebilir; sonra hep hazır. Bu pencereyi kapatma.' : 'İlk hazırlık 1-2 dakika sürebilir; sonra hep hazır. Bu pencereyi kapatma.') + '</small>');
      }).then(function (deste) {
        if (!acik || acik.kok !== kok || bu !== no) return;
        return cizVeSigdir(deste).then(function (kap) {
          if (!acik || acik.kok !== kok || bu !== no) { kap.remove(); return; }
          goster(kap, deste);
          if (secenek.indir) { secenek.indir = false; pdf(); }
        });
      }).catch(function (e) {
        if (!acik || acik.kok !== kok || bu !== no) return;
        bekle(esc(e.message || 'Slaytlar hazırlanamadı.') + '<br><small>Biraz sonra "Yeniden üret"e bas.</small>', true);
      });
    }
    yukle(false);
  }

  function bekle(msj, hata) {
    var kok = acik && acik.kok; if (!kok) return;
    ['.ozv-sahne', '.ozv-alt', '.ozv-bilgi'].forEach(function (s) { var x = kok.querySelector(s); if (x) x.remove(); });
    var w = kok.querySelector('.ozv-bekle');
    if (!w) { w = D.createElement('div'); w.className = 'ozv-bekle'; kok.appendChild(w); }
    w.innerHTML = (hata ? '<div style="font-size:34px">😕</div>' : '<div class="ozv-don"></div>') + '<p>' + msj + '</p>';
    kok.querySelector('[data-ozv-pdf]').disabled = kok.querySelector('[data-ozv-a4]').disabled = true;
    kok.querySelector('[data-ozv-yenile]').disabled = !hata;
    uzKilit(kok, !hata);
  }
  function uzKilit(kok, kapali) { Array.prototype.forEach.call(kok.querySelectorAll('[data-ozv-uz]'), function (d) { d.disabled = kapali; }); }

  function goster(kap, deste) {
    var kok = acik.kok;
    var w = kok.querySelector('.ozv-bekle'); if (w) w.remove();
    var sahne = D.createElement('div'); sahne.className = 'ozv-sahne';
    var olcek = D.createElement('div'); olcek.className = 'ozv-olcek';
    while (kap.firstChild) olcek.appendChild(kap.firstChild);
    kap.remove();
    sahne.appendChild(olcek);
    var alt = D.createElement('div'); alt.className = 'ozv-alt';
    alt.innerHTML = '<button type="button" data-ozv-geri aria-label="Önceki slayt">←</button><span class="ozv-say" aria-live="polite"></span><button type="button" data-ozv-ileri aria-label="Sonraki slayt">→</button>';
    var bilgi = D.createElement('p'); bilgi.className = 'ozv-bilgi';
    var kp = deste.kapsama;
    bilgi.textContent = (acik.uyari ? acik.uyari + ' · ' : '') + (kp && kp.bulunan ? 'Ders dosyasından ' + kp.islenen + '/' + kp.bulunan + ' bilgi slaytlarda' + (kp.hesap ? ' · ' + kp.hesap + ' hesap doğrulandı' : '') + ' · ' : '') + (W.innerWidth < W.innerHeight ? 'Yıldızlar tahminidir · Büyük görmek için telefonu yan çevir · kaydırarak gezin' : 'Yıldızlar tahminidir · ← → tuşlarıyla gezin');
    kok.appendChild(sahne); kok.appendChild(alt); kok.appendChild(bilgi);
    acik.deste = deste; acik.n = olcek.children.length; acik.i = 0; acik.olcek = olcek;
    alt.querySelector('[data-ozv-geri]').onclick = function () { git(acik.i - 1); };
    alt.querySelector('[data-ozv-ileri]').onclick = function () { git(acik.i + 1); };
    var bas = 0; sahne.addEventListener('touchstart', function (e) { bas = e.touches[0].clientX; }, { passive: true });
    sahne.addEventListener('touchend', function (e) { var dx = e.changedTouches[0].clientX - bas; if (Math.abs(dx) > 40) git(acik.i + (dx < 0 ? 1 : -1)); });
    kok.querySelector('[data-ozv-pdf]').disabled = kok.querySelector('[data-ozv-a4]').disabled = false;
    kok.querySelector('[data-ozv-yenile]').disabled = false;
    uzKilit(kok, false);
    kok.querySelector('.ozv-ad').textContent = deste.baslik || 'Akıllı Çalışma Slaytları';
    git(0); olcekle();
  }

  function git(i) {
    if (!acik || !acik.olcek) return;
    i = Math.max(0, Math.min(acik.n - 1, i)); acik.i = i;
    Array.prototype.forEach.call(acik.olcek.children, function (s, j) { s.classList.toggle('ozv-on', j === i); });
    acik.kok.querySelector('.ozv-say').textContent = (i + 1) + ' / ' + acik.n;
  }
  function olcekle() {
    if (!acik || !acik.olcek) return;
    var s = acik.olcek.parentNode, k = Math.min((s.clientWidth - 8) / GEN, (s.clientHeight - 8) / YUK);
    acik.olcek.style.transform = 'scale(' + Math.max(0.15, k) + ')';
  }
  function tus(e) {
    if (!acik) return;
    if (e.key === 'Escape') kapat();
    else if (e.key === 'ArrowRight' || e.key === 'PageDown') git(acik.i + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') git(acik.i - 1);
  }
  function kapat() {
    if (!acik) return;
    acik.kok.remove(); acik = null;
    D.removeEventListener('keydown', tus); W.removeEventListener('resize', olcekle);
  }
  function pdf(a4) {
    if (!acik || !acik.deste || acik.pdf) return;
    var bu = acik, dugme = bu.kok.querySelector(a4 ? '[data-ozv-a4]' : '[data-ozv-pdf]'), eski = dugme.textContent;
    bu.pdf = true; dugme.disabled = true; dugme.textContent = 'PDF hazırlanıyor…';
    pdfIndir(bu.kart, bu.deste, function (m) { dugme.textContent = m; }, a4 === true).then(function (yol) {
      var al = typeof showDashboardAlert === 'function' ? showDashboardAlert : function () { };
      if (yol === 'sunucu' || yol === 'tarayici') al('success', a4 === true ? 'A4 ders notu indirildi.' : 'Çalışma slaytları indirildi.');
      else if (yol === 'yazdir') al('success', 'Açılan pencerede "PDF olarak kaydet"i seç.');
      else al('error', 'Açılır pencere engellendi. Tarayıcıda bu siteye açılır pencere izni ver.');
    }).catch(function (e) { console.error('Slayt PDF hatası:', e); }).then(function () {
      bu.pdf = false; dugme.disabled = false; dugme.textContent = eski;
    });
  }

  /* DÜĞMELER BU DOSYADAN DA BAĞLANIR (24.11.2026). Canlıda dashboard.html yeniydi ama
     tarayıcı dashboard.js'in 4 saat önbellekteki ESKİ kopyasını kullandı: "slaytlar"
     düğmesinin dinleyicisi yoktu, "PDF" eski A4 dökümü indirdi. Yakalama evresinde
     (capture) dinlenince hangi dashboard.js yüklü olursa olsun iki düğme de slayta gider. */
  function aktifKart() {
    try { return typeof currentActiveStudyCard !== 'undefined' ? currentActiveStudyCard : null; } catch (e) { return null; }
  }
  W.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('#btn-study-slides, #btn-export-pdf') : null;
    if (!b) return;
    var kart = aktifKart();
    if (!kart || !kart.id) return; // kart yoksa dashboard.js kendi uyarısını versin
    e.preventDefault(); e.stopImmediatePropagation();
    ac(kart, b.id === 'btn-export-pdf' ? { indir: true } : {});
  }, true);

  W.AcadexOzetSlayt = { ac: ac, kapat: kapat, desteHtml: desteHtml, pdfBelgesi: pdfBelgesi, normalize: normalize, sigdir: sigdir, grupla: grupla, a4Html: a4Html, a4Dagit: a4Dagit, pdfIndir: pdfIndir, zenginGetir: zenginGetir, hazirDeste: hazirDeste, CSS: CSS, _esc: esc, _yaz: yaz };
})(window);
