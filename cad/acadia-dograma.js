/* ===================== ACADEX CAD · ACADIA DOĞRAMA, CAM VE GİYDİRME CEPHE BİLGİ BANKASI (13.12.2026) =====================
   Acadia'nın pencere türü, cam modeli ve cephe sistemi seçimini GEREKÇESİYLE anlatması için yerel bilgi bankası
   (ağ yok). Metinler Acadex'in ÖZGÜN anlatımıdır; telifli kitaplardan (DETAIL, Ching vb.) metin alınmaz, yalnız okuma
   önerisi verilir. Sayılar "tipik aralık"tır (üretici ve cam paketine göre değişir); yasal sınır değer YAZILMAZ,
   öğrenci TS 825'te kendi iklim bölgesinin güncel değerine yönlendirilir.
   Seçici (DT.secici / CDOGRAMA.oner): kullanım, kat sayısı, cephe yönü, iklim, gürültü, tam cam → cephe sistemi +
   doğrama + cam paketi + gerekçe + ilgili detay reçetesi (cad-detay.js). Acadia sohbetinde soru ise cevaplar,
   "…çiz" ise detay motoruna bırakır. Test tests/acadia-dograma.js */
(function () {
'use strict';
var W = window, D = document;
var X = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var B = W.CDOGRAMA = {};
/* açık / ücretsiz okuma (metin kopyalanmaz; bağlantı ve atıf) */
var KAYNAK = {
  wbdg: 'WBDG Building Envelope Design Guide (NIBS, ücretsiz çevrim içi)',
  gsa: 'ABD GSA ve VA tasarım şartnameleri (kamu yayını; telif işaretli bölümler hariç)',
  wiki: 'Wikipedia: Curtain wall / Insulated glazing / Low-emissivity glass (CC BY-SA)',
  ts825: 'TS 825 Binalarda ısı yalıtım kuralları (güncel sınır değerler için)',
  byk: 'Binaların Yangından Korunması Hakkında Yönetmelik (mevzuat.gov.tr)',
  ts13830: 'TS EN 13830 Giydirme cepheler — ürün standardı',
  ts12150: 'TS EN 12150 / 14449 temperli ve lamine güvenlik camları',
  kitap: 'Okuma önerisi (telifli, içerik kopyalanmaz): DETAIL "Building Openings Construction Manual", "Glass Construction Manual"; Ching "Building Construction Illustrated"'
};
B.KAYNAK = KAYNAK;
/* ---------------- konular ---------------- */
var KONU = [
  { id: 'dograma-malzeme', ad: 'Doğrama malzemeleri', anahtar: ['pvc', 'alüminyum doğrama', 'ahşap pencere', 'ahşap-alüminyum', 'doğrama türü', 'pencere malzemesi', 'çelik doğrama'],
    metin: 'PVC: ekonomik, çok odacıklı profil iyi ısıl performans verir; büyük ve koyu renkli kanatlarda genleşme ve sehim sınırlıdır, çelik takviye gerekir. Alüminyum: ince kesit, büyük açıklık, uzun ömür; mutlaka ısı yalıtımlı (poliamid ısı kesicili) profil seçilmeli, yoksa kasa ısı köprüsü olur. Ahşap: iyi ısıl performans ve sıcak görünüm, düzenli bakım ister. Ahşap-alüminyum: içte ahşap, dışta bakım istemeyen alüminyum kapak. Çelik: çok ince silüet (restorasyon, endüstriyel), ısı kesicili sistemleri pahalıdır.',
    tablo: [['Malzeme', 'Tipik kasa Uf', 'Not'], ['PVC (5–7 odacık)', '≈ 1,0–1,4 W/m²K', 'takviyeli, ekonomik'], ['Alüminyum ısı yalıtımlı', '≈ 1,4–2,5 W/m²K', 'ince, büyük açıklık'], ['Ahşap (68–92 mm)', '≈ 1,1–1,5 W/m²K', 'bakım ister'], ['Ahşap-alüminyum', '≈ 1,0–1,3 W/m²K', 'dış kapaklı']],
    kaynak: ['wbdg', 'wiki', 'ts825'] },
  { id: 'acilim', ad: 'Pencere açılım türleri', anahtar: ['açılım', 'vasistas', 'çift açılım', 'sürme', 'kaldır sür', 'katlanır', 'pivot', 'giyotin', 'sabit pencere'],
    metin: 'Sabit: en ucuz ve en sızdırmaz; havalandırma ve dış cam temizliği ayrı düşünülmeli. Çift açılım (iç açılım + vasistas): konutta en yaygın; vasistas hırsızlığa ve yağmura karşı güvenli havalandırma sağlar. Dışa açılım: yağmur basıncına iyi direnir, yüksek katta temizlik zordur. Sürme: kanat odaya girmez; klasik sürme hava sızdırır, kaldır-sür (lift & slide) contalı ve geniş açıklıklıdır. Katlanır: açıklığın tamamı açılır (teras, kafe). Pivot ve giyotin özel durumlar içindir. Yüksek katta açılır kanat yerine sınırlı açılan vasistas ve düşmeye karşı korkuluk düşünülür.',
    kaynak: ['wbdg', 'wiki'] },
  { id: 'cam-modelleri', ad: 'Cam modelleri ve paketleri', anahtar: ['ısıcam', 'low-e', 'lowe', 'düşük yayınım', 'güneş kontrol', 'temperli', 'lamine', 'üçlü cam', 'akustik cam', 'yangın camı', 'argon', 'cam paketi', 'cam türü', 'cam modeli', 'ug değeri', 'g değeri'],
    metin: 'Isıcam: iki ya da üç cam arasına kuru hava/argon doldurulmuş paket; ara boşluk ısı kaybını azaltır. Low-e (düşük yayınımlı) kaplama içeriden ısının kaçmasını azaltır: kuzeyde ve soğuk iklimde öncelik. Güneş kontrol kaplaması güneş ısısını (g değeri) düşürür: batı ve güney cephede, ofislerde aşırı ısınmayı ve soğutma yükünü azaltır. Temperli cam kırılınca küçük, keskin olmayan parçalara ayrılır (darbe, insan çarpma riski). Lamine cam araya PVB folyo konmuş iki camdır; kırılınca yerinde kalır: korkuluk, tepe camı, yüksek cephe ve güvenlikte kullanılır. Isıl işlemli (heat-strengthened) cam güneşle ısıl kırılmaya dayanıklıdır. Akustik lamine cam ses için özel ara katman taşır. Yangın camı belirli bir süre alev/duman (E) ya da ısı (EI) geçirmez. Sıcak kenar (warm-edge) çıta kenardaki yoğuşmayı azaltır.',
    tablo: [['Paket', 'Tipik Ug', 'Tipik g'], ['4-16-4 hava, kaplamasız', '≈ 2,7–2,8', '≈ 0,75–0,78'], ['4-16-4 argon + low-e', '≈ 1,0–1,1', '≈ 0,55–0,63'], ['Güneş kontrol + low-e', '≈ 1,0–1,1', '≈ 0,25–0,45'], ['Üçlü cam, 2 low-e, argon', '≈ 0,5–0,7', '≈ 0,45–0,55']],
    kaynak: ['wiki', 'ts12150', 'ts825', 'wbdg'] },
  { id: 'giydirme-sistemleri', ad: 'Giydirme cephe sistemleri', anahtar: ['giydirme cephe', 'curtain wall', 'stick', 'çubuk sistem', 'unitized', 'panel sistem', 'kapaklı', 'silikon cephe', 'ssg', 'yapısal silikon', 'spider', 'nokta tutuculu', 'çift kabuk', 'tam cam', 'full cam', 'cam bina', 'cam cephe'],
    metin: 'Çubuk (stick) sistem: dikme ve kayıtlar şantiyede tek tek kurulur, cam sonra takılır; az katlı ve düzensiz cephede ekonomik, işçilik ve hava koşuluna bağımlı. Panel (unitized): kat yüksekliğinde paneller fabrikada camıyla birleşir, vinçle asılır; yüksek binada hızlı ve kalite denetimli, panel birleşimi erkek-dişi contalıdır ve kat hareketini karşılar. Kapaklı sistemde cam dıştan baskı profili ve kapakla tutulur: görünür çizgiler. Yarım silikon (yatay ya da düşey kapaklı), tam silikon (SSG) sistemde cam taşıyıcıya yapısal silikonla yapıştırılır: dıştan kesintisiz cam görünür; yapısal silikon tasarımı ve mekanik emniyet tutucusu önemlidir. Nokta tutuculu (spider) sistemde cam delinip paslanmaz tutuculara asılır, arkada cam kanat ya da çelik/kablo taşıyıcı olur: lobi ve atriumda en şeffaf çözüm; lamine-temperli cam şarttır. Çift kabuk cephede iki cam katman arasında havalandırılan boşluk vardır: güneş kırıcı boşluğa konur, gürültü ve rüzgârlı yüksek katlarda doğal havalandırma sağlar; yangın ve duman için kat kat bölünmelidir.',
    kaynak: ['wbdg', 'ts13830', 'byk', 'gsa', 'kitap'] },
  { id: 'tam-cam-bina', ad: 'Tam cam bina tasarımı', anahtar: ['tam cam bina', 'full cam bina', 'cam kule', 'cam ofis', 'şeffaf cephe'],
    metin: 'Tam cam binada sorun cam değil enerjidir: geniş cam yüzey kışın ısı kaybeder, yazın güneşle aşırı ısınır. Sırası şöyle düşünülür: (1) yön: kuzey düşük g serbest, güney yatay güneş kırıcı, doğu/batı düşük g + dikey kırıcı ya da çift kabuk; (2) opak oran: kat hizasında spandrel bandı yangın ayrımı ve yalıtım içindir; (3) cam: dış cam ısıl işlemli/temperli, iç cam düşme riskinde lamine; güneş kontrol + low-e, argon, sıcak kenar; (4) sistem: az katta çubuk, yüksekte panel; (5) yangın: kat arası bariyer, yangın kaçış merdiveni çevresinde yangına dayanıklı cam; (6) bakım: cephe temizlik makinesi (BMU) rayı tasarımda baştan yer alır.',
    kaynak: ['wbdg', 'byk', 'ts825', 'ts13830'] }
];
B.KONU = KONU;
var kucuk = function (s) { return String(s || '').toLocaleLowerCase('tr'); };
B.bul = function (metin) {
  var t = kucuk(metin), en = null, ep = 0;
  KONU.forEach(function (k) { var p = 0; k.anahtar.forEach(function (a) { if (t.indexOf(a) >= 0) p += a.length > 6 ? 3 : 2; }); if (p > ep) { ep = p; en = k; } });
  return ep >= 2 ? en : null;
};

/* ---------------- seçici: bağlamdan öneri ---------------- */
B.oner = function (o) {
  o = o || {}; var kat = o.kat || 3, yon = o.yon || '', tamCam = !!o.tamCam, kul = o.kullanim || 'konut', gur = !!o.gurultu, iklim = o.iklim || 2, out = { gerekce: [] };
  var g = function (t) { out.gerekce.push(t); };
  if (tamCam || kul === 'ofis' && kat > 4) {
    out.sistem = kat > 8 ? 'Panel (unitized) giydirme cephe' : kat > 3 ? 'Çubuk ya da panel giydirme cephe' : 'Çubuk (stick) giydirme cephe';
    g(kat > 8 ? 'Yüksek binada paneller fabrikada camlı gelir, kat hareketini birleşim contası karşılar, montaj hızlıdır.' : 'Az/orta katta şantiyede kurulan çubuk sistem ekonomiktir.');
    if (o.prestij) { out.sistem += ' + lobi/atriumda nokta tutuculu (spider) cam'; g('Lobide en şeffaf çözüm nokta tutuculu camdır; lamine-temperli cam şarttır.'); }
    out.detay = kat > 8 ? ['unitized-panel', 'giydirme-doseme'] : ['giydirme-dikme', 'giydirme-doseme'];
    out.dograma = 'Cephe sistemine entegre ısı yalıtımlı alüminyum açılır kanat (sınırlı açılan vasistas / dışa paralel açılım)';
  } else {
    out.sistem = 'Delikli cephe (duvar içinde pencere)'; out.detay = ['pencere-denizlik', 'pencere-lento'];
    out.dograma = kul === 'konut' ? 'PVC ya da ısı yalıtımlı alüminyum, çift açılım (iç açılım + vasistas)' : 'Isı yalıtımlı alüminyum, vasistas/çift açılım';
    g('Konutta çift açılım hem temizlik hem güvenli havalandırma sağlar.');
  }
  var cam = iklim >= 3 ? 'Üçlü cam, 2 low-e, argon, sıcak kenar' : '4-16-4 argon + low-e, sıcak kenar';
  if (/batı|bati|güney|guney|doğu|dogu/.test(yon) || tamCam) { cam = cam.replace('low-e', 'güneş kontrol + low-e'); g('Güney/doğu/batı cephede güneş kontrol kaplaması g değerini düşürür, aşırı ısınmayı önler; güneyde yatay, doğu/batıda dikey güneş kırıcı eklenir.'); }
  else if (/kuzey/.test(yon)) g('Kuzeyde güneş kazancı azdır: low-e ve düşük Ug öncelik; g değerini düşürmeye gerek yok.');
  if (gur) { cam += ', akustik lamine iç cam'; g('Gürültülü yolda farklı kalınlıkta ve akustik lamine camlı paket sesi daha iyi keser.'); }
  if (tamCam || kat > 1) { cam += '; dış cam ısıl işlemli/temperli, düşme riskinde iç cam lamine'; g('Yere yakın, korkuluk yerine geçen ve yüksek cephe camlarında kırılınca yerinde kalan lamine cam kullanılır.'); }
  out.cam = cam; out.kaynak = ['ts825', 'ts12150', 'byk', 'wbdg'];
  g('Isıl performansı TS 825\'te bulunduğun iklim bölgesinin güncel sınır değeriyle karşılaştır; buradaki değerler tipik aralıktır.');
  return out;
};
/* metinden bağlam çıkar: "12 katlı güney cepheli tam cam ofis, yol kenarı" */
B.baglam = function (metin) {
  var t = kucuk(metin), m;
  return { kat: (m = /(\d{1,3})\s*kat/.exec(t)) ? +m[1] : null, yon: (/(kuzey|güney|guney|doğu|dogu|batı|bati)/.exec(t) || [])[1] || '', tamCam: /tam cam|full cam|cam cephe|cam bina|giydirme/.test(t),
    kullanim: /ofis|büro|plaza/.test(t) ? 'ofis' : /okul|hastane|otel|avm/.test(t) ? 'kamu' : 'konut', gurultu: /yol|gürültü|havalimanı|otoyol|cadde/.test(t), prestij: /lobi|atrium|giriş holü/.test(t), iklim: /erzurum|kars|ardahan|soğuk iklim|4\. bölge/.test(t) ? 4 : /ankara|sivas|kayseri|3\. bölge/.test(t) ? 3 : 2 };
};

/* ---------------- Acadia cevabı ---------------- */
var tablo = function (t) { return t ? '<table class="dg-t">' + t.map(function (r, i) { return '<tr>' + r.map(function (c) { return (i ? '<td>' : '<th>') + X(c) + (i ? '</td>' : '</th>'); }).join('') + '</tr>'; }).join('') + '</table>' : ''; };
var kaynakHtml = function (L) { return '<span class="cd-not"><b>Kaynak / okuma:</b> ' + L.map(function (k) { return X(KAYNAK[k] || k); }).join(' · ') + '</span>'; };
B.cevap = function (metin) {
  var t = kucuk(metin), k = B.bul(metin), ctx = B.baglam(metin), oneriIste = /hangi|ne olmalı|ne seç|öner|nasıl olmalı|uygun/.test(t);
  if (!k && !oneriIste) return null;
  var h = '';
  if (oneriIste && (ctx.kat || ctx.yon || ctx.tamCam || /pencere|cam|cephe|doğrama/.test(t))) {
    var o = B.oner(ctx);
    h += '<b>Önerim</b><ul><li><b>Cephe sistemi:</b> ' + X(o.sistem) + '</li><li><b>Doğrama:</b> ' + X(o.dograma) + '</li><li><b>Cam paketi:</b> ' + X(o.cam) + '</li></ul><b>Neden?</b><ul>' + o.gerekce.map(function (g) { return '<li>' + X(g) + '</li>'; }).join('') + '</ul>' +
      '<div class="cd-row">' + o.detay.map(function (id) { var r = W.CDETAY && W.CDETAY.bul(id); return r ? '<button type="button" class="cd-btn ince" data-dg-ciz="' + id + '">' + X(r.ad.split(' · ').slice(0, 2).join(' · ')) + ' detayını çiz</button>' : ''; }).join('') + '</div>' + kaynakHtml(o.kaynak);
  }
  if (k) h += (h ? '<hr>' : '') + '<b>' + X(k.ad) + '</b><p>' + X(k.metin) + '</p>' + tablo(k.tablo) + (k.tablo ? '<span class="cd-not">Tipik aralıklardır; ürün ve cam paketine göre değişir.</span><br>' : '') + kaynakHtml(k.kaynak);
  return h || null;
};
var stil = function () { if (D.getElementById('dg-stil')) return; var s = D.createElement('style'); s.id = 'dg-stil'; s.textContent = '.dg-t{border-collapse:collapse;font-size:12px;margin:6px 0}.dg-t th,.dg-t td{border:1px solid rgba(127,127,127,.35);padding:3px 6px;text-align:left}'; D.head.appendChild(s); };
var bagla = function () {
  var Y = W.CACADIA; if (!Y || !Y.gonder || Y._dg) return; Y._dg = true; var g0 = Y.gonder;
  Y.gonder = function (t) {
    if (/çiz|koy|ekle|taslak/.test(kucuk(t))) return g0.apply(Y, arguments);
    var h = B.cevap(t); if (!h) return g0.apply(Y, arguments);
    var mesaj = Y.mesaj || (Y.hibrit && Y.hibrit.mesaj); if (!mesaj) return g0.apply(Y, arguments);
    stil(); if (W.CACW && W.CACW.ac && W.CACW.acikMi && !W.CACW.acikMi()) W.CACW.ac(false); mesaj('o', X(t)); mesaj('a', h);
  };
  D.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-dg-ciz]'); if (!b || !W.CDETAY) return; var u = W.CDETAY.ciz(b.getAttribute('data-dg-ciz')); var mesaj = Y.mesaj || (Y.hibrit && Y.hibrit.mesaj); if (mesaj) mesaj('a', W.CDETAY.aciklama(u)); });
};
bagla(); setTimeout(bagla, 0);
})();
