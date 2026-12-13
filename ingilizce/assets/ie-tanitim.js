/* ==========================================================================
   ACADINGO IELTS · Acadia tanıtımları (assets/ie-tanitim.js), 12.12.2026
     IE.sinema.oynat(ad)   ad: 'acilis' | 'listening' | 'reading' | 'task1' | 'task2' | 'speaking'
     IE.tur.basla()        rehberli panel turu (üst menü sekmeleri, ışıklı halka + balon)
   Açılış sahnesi panele İLK girişte (Yolculuk) kendiliğinden bir kez oynar; atlanabilir. Görüldü bilgisi
   IE.durum().tanitim {acilis, tur} (hesapla eşitlenir). Yolculuk'ta "tekrar izle / panel turu" kartı,
   her bölüm girişinde "▶ Bu bölüm 1 dakikada" düğmesi (ie-cekirdek → 'ie:sayfa' olayı).
   Ses YOK (sahip kararı): Acadia altyazıyla anlatır. Çizimler HTML/CSS/SVG; dış görsel/video yok.
   Bilgiler genel ve kalıcı IELTS bilgisidir (süre, bölüm, band yuvarlama); sınav metni alıntılanmaz.
   Hareket azaltılınca animasyonlar kapanır, altyazı ve içerik aynen kalır.
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, IE = W.IE; if (!IE) return;
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ac = function (kos) { return W.ACX && W.ACX.acadiaSvg ? W.ACX.acadiaSvg(kos) : ''; };
  var sakin = function () { return IE.sakin ? IE.sakin() : false; };
  var g = function (s) { return 'style="--g:' + s + 's"'; };   /* animasyon gecikmesi */

  /* ---------- sahneler: { kos (Acadia kostümü), sure ms, alt [[ms, metin]], html } ---------- */
  var BECERI = [['listening', 'Listening', '4 bölüm · 40 soru', 'var(--listening)'], ['reading', 'Reading', '3 metin · 40 soru', 'var(--reading)'], ['writing', 'Writing', '2 görev', 'var(--writing)'], ['speaking', 'Speaking', '3 bölüm · görüşme', 'var(--speaking)']];
  var FILM = {
    acilis: { baslik: 'Acadia ile 1 dakikada IELTS', sahneler: [
      { kos: 'hub', sure: 7200, alt: [[0, 'Merhaba! Ben Acadia.'], [2200, 'Bu panelde IELTS Academic\'e birlikte hazırlanacağız.'], [4600, 'Önce sınavı bir dakikada tanıyalım.']],
        html: '<div class="ts-orta"><div class="ts-dev ts-pop">' + ac('hub') + '</div><h2 class="ts-bas ts-gir" ' + g(.5) + '>IELTS\'e hoş geldin</h2><p class="ts-alt ts-gir" ' + g(1.1) + '>Acadingo · IELTS Academic paneli</p></div>' },
      { kos: 'hub', sure: 8200, alt: [[0, 'IELTS dört beceriyi ölçer.'], [2300, 'Dinleme, okuma, yazma ve konuşma.'], [4800, 'Her biri 0 ile 9 arasında ayrı bir band alır.']],
        html: '<div class="ts-izgara4">' + BECERI.map(function (b, i) { return '<div class="ts-kart ts-pop" style="--g:' + (.3 + i * .45) + 's;--t:' + b[3] + '"><span class="ts-mini">' + ac(b[0]) + '</span><b>' + b[1] + '</b><small>' + b[2] + '</small><i class="ts-band ts-gir" ' + g(4.9 + i * .2) + '>0–9</i></div>'; }).join('') + '</div>' },
      { kos: 'hub', sure: 9600, alt: [[0, 'Sınav günü Listening, Reading ve Writing arka arkaya yapılır.'], [3200, 'Aralarında mola yoktur; toplam yaklaşık 2 saat 45 dakika.'], [6200, 'Speaking yüz yüze bir görüşmedir: aynı gün ya da birkaç gün önce veya sonra olabilir.']],
        html: '<div class="ts-cizelge"><h3 class="ts-gir">Sınav günü</h3>' +
          [['Listening', 30, '30 dk', 'var(--listening)', 'kâğıt sınavda +10 dk cevap aktarma'], ['Reading', 60, '60 dk', 'var(--reading)', 'ek süre yok'], ['Writing', 60, '60 dk', 'var(--writing)', 'Task 1 + Task 2']].map(function (s, i) {
            return '<div class="ts-satir"><span>' + s[0] + '</span><div class="ts-cubuk" style="--w:' + (s[1] / 60 * 100) + '%;--t:' + s[3] + ';--g:' + (.4 + i * 1) + 's"><b>' + s[2] + '</b></div><small class="ts-gir" ' + g(1 + i * 1) + '>' + s[4] + '</small></div>';
          }).join('') +
          '<div class="ts-satir ts-ayri ts-gir" ' + g(6.2) + '><span>Speaking</span><div class="ts-cubuk" style="--w:22%;--t:var(--speaking);--g:6.3s"><b>11–14 dk</b></div><small>ayrı oturum</small></div>' +
          '<p class="ts-toplam ts-pop" ' + g(3.4) + '>≈ 2 sa 45 dk</p></div>' },
      { kos: 'hub', sure: 10500, alt: [[0, 'Dört bandın ortalaması genel bandı verir.'], [3200, 'Örneğin ortalama 6,25 çıkarsa genel band 6,5 olur.'], [6800, '6,75 çıkarsa 7\'ye yuvarlanır: hep en yakın yarım banda, yukarı doğru.']],
        html: '<div class="ts-band-s"><div class="ts-cetvel">' + Array.from({ length: 10 }, function (_, i) { return '<span style="--x:' + (i / 9 * 100) + '%">' + i + '</span>'; }).join('') + '</div>' +
          '<div class="ts-cipler">' + [['L', '6.5', 'var(--listening)'], ['R', '6.0', 'var(--reading)'], ['W', '6.0', 'var(--writing)'], ['S', '6.5', 'var(--speaking)']].map(function (c, i) { return '<b class="ts-cip ts-pop" style="--t:' + c[2] + ';--g:' + (.4 + i * .35) + 's">' + c[0] + ' ' + c[1] + '</b>'; }).join('') + '</div>' +
          '<p class="ts-hesap ts-gir" ' + g(2.6) + '>(6,5 + 6,0 + 6,0 + 6,5) ÷ 4 = <b>6,25</b></p>' +
          '<div class="ts-yuvarla"><span class="ts-gir" ' + g(3.6) + '>6,25</span><i class="ts-ok ts-gir" ' + g(4.2) + '>→</i><b class="ts-pop" ' + g(4.6) + '>6,5</b><span class="ts-gir ts-ikinci" ' + g(7) + '>6,75</span><i class="ts-ok ts-gir" ' + g(7.5) + '>→</i><b class="ts-pop" ' + g(7.9) + '>7,0</b></div></div>' },
      { kos: 'reading', sure: 9000, alt: [[0, 'İki tür IELTS var: Academic ve General Training.'], [3300, 'Listening ve Speaking ikisinde de aynıdır; Reading ve Writing değişir.'], [6300, 'Bu panel Academic\'e göre hazırlandı.']],
        html: '<div class="ts-iki"><div class="ts-kart ts-sec ts-pop" style="--t:var(--c);--g:.3s"><b>Academic</b><ul><li>Üniversite ve meslek başvurusu</li><li>Reading: akademik metinler</li><li>Writing Task 1: grafik, tablo, süreç</li></ul><i class="ts-rozet ts-pop" ' + g(6.4) + '>bu panel</i></div>' +
          '<div class="ts-kart ts-pop" style="--t:var(--ink3);--g:.9s"><b>General Training</b><ul><li>İş ve göç başvuruları</li><li>Reading: gündelik ve iş metinleri</li><li>Writing Task 1: mektup</li></ul></div>' +
          '<p class="ts-ortak ts-gir" ' + g(3.4) + '>Listening ve Speaking: ikisinde aynı</p></div>' },
      { kos: 'hub', sure: 11000, son: true, alt: [[0, 'Önerim şu sıra:'], [1600, 'Önce Tanı ile başla, sonra her bölümü ayrı çalış.'], [5000, 'Hazır hissedince tam deneme yap; karnende zayıf noktalarını gör.'], [8400, 'Hazırsan başlayalım!']],
        html: '<div class="ts-yol"><svg viewBox="0 0 800 120" aria-hidden="true"><path class="ts-ciz" d="M40 80 C 180 10, 260 110, 400 60 S 640 10, 760 70"/></svg>' +
          [['🧭', 'Tanı', 'sınavı tanı'], ['📚', 'Çalış', 'dört bölüm'], ['⏱️', 'Deneme', 'tam sınav'], ['📊', 'Karne', 'gidişat ve plan']].map(function (d, i) { return '<div class="ts-durak ts-pop" style="--x:' + [5, 36, 64, 93][i] + '%;--g:' + (1.6 + i * 1.6) + 's"><i>' + d[0] + '</i><b>' + d[1] + '</b><small>' + d[2] + '</small></div>'; }).join('') +
          '<span class="ts-yuruyen" aria-hidden="true">' + ac('hub') + '</span></div>' +
          '<div class="ts-cta ts-gir" ' + g(8.4) + '><button type="button" class="btn ana" data-ts-git="tani">Tanıya başla →</button><button type="button" class="btn" data-ts-tur>Panel turunu göster</button></div>' }
    ] },

    listening: { baslik: 'Listening 1 dakikada', sahneler: [
      { kos: 'listening', sure: 8600, alt: [[0, 'Listening dört bölümdür, toplam 40 soru.'], [2800, 'Part 1 ve 2 gündelik hayattan, Part 3 ve 4 eğitim ve akademik konulardan.'], [6000, 'Bölümler ilerledikçe zorlaşır.']],
        html: '<div class="ts-merdiven">' + [['Part 1', 'iki kişi · gündelik konuşma', '👥'], ['Part 2', 'tek kişi · duyuru, tanıtım', '🎙️'], ['Part 3', 'en çok dört kişi · ders/ödev tartışması', '🗣️'], ['Part 4', 'tek kişi · akademik ders', '🎓']].map(function (p, i) { return '<div class="ts-basamak ts-pop" style="--i:' + i + ';--g:' + (.3 + i * .6) + 's;--t:var(--listening)"><i>' + p[2] + '</i><b>' + p[0] + '</b><small>' + p[1] + '</small><span>10 soru</span></div>'; }).join('') + '</div>' },
      { kos: 'listening', sure: 8800, alt: [[0, 'Kayıt yalnız bir kez çalar; geri saramazsın.'], [2900, 'Her bölümden önce soruları okumak için kısa bir süre verilir.'], [5900, 'Cevaplar çoğunlukla soru sırasıyla duyulur.']],
        html: '<div class="ts-orta"><div class="ts-dalga">' + Array.from({ length: 28 }, function (_, i) { return '<i style="--i:' + i + '"></i>'; }).join('') + '</div><b class="ts-bilet ts-pop" ' + g(.8) + '>▶ 1×</b><p class="ts-alt ts-gir" ' + g(3) + '>önce oku → sonra dinle → cevaplar sırayla</p></div>' },
      { kos: 'listening', sure: 9400, alt: [[0, 'Dikkat: konuşmacılar sık sık fikir değiştirir.'], [3000, 'İlk duyduğun değil, son karar doğru cevaptır.'], [6200, 'Kelime sınırını aşarsan cevap yanlış sayılır.']],
        html: '<div class="ts-orta"><p class="ts-konusma ts-gir" ' + g(.3) + '>“Let\'s meet on <span class="ts-yanlis">Sunday</span>… actually, let\'s make it <span class="ts-dogru">Saturday</span>.”</p>' +
          '<p class="ts-sinir ts-gir" ' + g(6.2) + '>Write <b>ONE WORD AND/OR A NUMBER</b> · “on Saturday morning” ✗ · “Saturday” ✓</p></div>' }
    ] },

    reading: { baslik: 'Reading 1 dakikada', sahneler: [
      { kos: 'reading', sure: 8600, alt: [[0, 'Reading\'de üç uzun metin ve 40 soru var.'], [2800, 'Metinler kitap, dergi ve gazetelerden alınmış akademik yazılardır.'], [6000, 'Metinler giderek zorlaşır.']],
        html: '<div class="ts-yigin">' + [1, 2, 3].map(function (n, i) { return '<div class="ts-sayfa ts-pop" style="--i:' + i + ';--g:' + (.3 + i * .6) + 's"><b>Passage ' + n + '</b>' + '<i></i>'.repeat(7) + '<small>' + ['13 soru', '13 soru', '14 soru'][i] + '</small></div>'; }).join('') + '<p class="ts-toplam ts-pop" ' + g(2.6) + '>≈ 2.700 kelime</p></div>' },
      { kos: 'reading', sure: 8800, alt: [[0, 'Süre 60 dakika ve ek süre yok.'], [2600, 'Cevapları da bu sürenin içinde yazarsın.'], [5400, 'Her metne yaklaşık 20 dakika ayır; takıldığın soruda bekleme.']],
        html: '<div class="ts-cizelge"><h3 class="ts-gir">60 dakika</h3><div class="ts-uc">' + [['Passage 1', 'var(--reading)'], ['Passage 2', '#2a6a8f'], ['Passage 3', 'var(--ink)']].map(function (p, i) { return '<div class="ts-cubuk" style="--w:100%;--t:' + p[1] + ';--g:' + (.4 + i * .9) + 's"><b>' + p[0] + ' · ~20 dk</b></div>'; }).join('') + '</div><p class="ts-alt ts-gir" ' + g(2.6) + '>süre bitince kalem bırakılır: cevaplar süre içinde</p></div>' },
      { kos: 'reading', sure: 9200, alt: [[0, 'Soru tipleri çeşitlidir; her birinin kendi taktiği var.'], [3200, 'Yanlış cevap puan götürmez: hiçbir soruyu boş bırakma.'], [6200, 'Bu panelde her cevabı metindeki kanıtıyla göreceksin.']],
        html: '<div class="ts-etiketler">' + ['TRUE / FALSE / NOT GIVEN', 'YES / NO / NOT GIVEN', 'Boşluk doldurma', 'Başlık seçme', 'Paragraf eşleştirme', 'Çoktan seçmeli', 'Cümle sonu eşleştirme'].map(function (t, i) { return '<span class="ts-pop" style="--g:' + (.2 + i * .3) + 's">' + t + '</span>'; }).join('') + '</div><p class="ts-vurgu ts-gir" ' + g(3.2) + '>yanlış cevap = 0 puan, ceza yok</p>' }
    ] },

    task1: { baslik: 'Writing Task 1 1 dakikada', sahneler: [
      { kos: 'writing', sure: 9000, alt: [[0, 'Task 1\'de bir grafik, tablo, harita ya da süreç şeması görürsün.'], [3200, 'Ana özellikleri seçip karşılaştırarak en az 150 kelime yazarsın.'], [6400, 'Önerilen süre 20 dakika.']],
        html: '<div class="ts-grafik"><svg viewBox="0 0 400 200" aria-hidden="true"><path class="ts-eksen" d="M40 20 V170 H380"/><path class="ts-ciz ts-c1" d="M40 150 L120 130 L200 95 L280 70 L360 40"/><path class="ts-ciz ts-c2" d="M40 70 L120 80 L200 100 L280 120 L360 135"/></svg>' +
          '<div class="ts-etiket ts-pop" ' + g(3.2) + '>≥ 150 kelime</div><div class="ts-etiket ts-e2 ts-pop" ' + g(6.4) + '>≈ 20 dk</div></div>' },
      { kos: 'writing', sure: 9400, alt: [[0, 'En önemli cümle overview: genel eğilimi söyler.'], [3400, 'Overview yazmazsan yüksek band almak zordur.'], [6400, 'Kendi yorumunu ya da nedenleri ekleme; yalnız veriyi anlat.']],
        html: '<div class="ts-orta"><p class="ts-daktilo"><span>Overall, sales of electric cars rose steadily, while petrol car sales fell over the period.</span></p><p class="ts-alt ts-gir" ' + g(6.4) + '>✓ eğilim · ✓ karşılaştırma · ✗ “because people care about the planet”</p></div>' },
      { kos: 'writing', sure: 8800, alt: [[0, 'Dört paragraf yeterli:'], [1800, 'giriş, overview ve iki ayrıntı paragrafı.'], [5000, 'Stüdyoda bunu adım adım kuracağız.']],
        html: '<div class="ts-tuglalar">' + [['Giriş', 'soruyu kendi cümlelerinle yeniden yaz'], ['Overview', 'iki üç ana eğilim'], ['Ayrıntı 1', 'sayılarla karşılaştırma'], ['Ayrıntı 2', 'kalan önemli özellikler']].map(function (t, i) { return '<div class="ts-tugla ts-pop" style="--g:' + (.4 + i * .7) + 's;--t:var(--writing)"><b>' + t[0] + '</b><small>' + t[1] + '</small></div>'; }).join('') + '</div>' }
    ] },

    task2: { baslik: 'Writing Task 2 1 dakikada', sahneler: [
      { kos: 'writing', sure: 9000, alt: [[0, 'Task 2 bir görüş yazısıdır: en az 250 kelime.'], [3000, 'Önerilen süre 40 dakika.'], [5400, 'Writing puanında Task 2, Task 1\'in iki katı ağırlıktadır.']],
        html: '<div class="ts-terazi"><div class="ts-kefe ts-pop" style="--t:var(--ink3);--g:.4s"><b>Task 1</b><small>1 pay</small></div><div class="ts-kefe ts-agir ts-pop" style="--t:var(--writing);--g:.9s"><b>Task 2</b><small>2 pay</small></div>' +
          '<p class="ts-alt ts-gir" ' + g(3) + '>≥ 250 kelime · ≈ 40 dk</p></div>' },
      { kos: 'writing', sure: 10200, alt: [[0, 'Girişte soruyu yeniden ifade et ve pozisyonunu söyle.'], [3400, 'Her gövde paragrafı tek fikir: konu cümlesi, açıklama, örnek.'], [7000, 'Sonuçta pozisyonunu yinele; yeni fikir ekleme.']],
        html: '<div class="ts-tuglalar">' + [['Giriş', 'soru + tez (pozisyonun)', .3], ['Gövde 1', 'konu cümlesi · açıklama · örnek', 3.4], ['Gövde 2', 'ikinci fikir ya da karşı görüş', 4.4], ['Sonuç', 'pozisyonu yinele', 7]].map(function (t) { return '<div class="ts-tugla ts-pop" style="--g:' + t[2] + 's;--t:var(--writing)"><b>' + t[0] + '</b><small>' + t[1] + '</small></div>'; }).join('') + '</div>' },
      { kos: 'writing', sure: 9000, alt: [[0, 'Yazın dört ölçütle puanlanır; her biri eşit ağırlıkta.'], [3200, 'Soruya tam cevap, düzen, kelime ve dil bilgisi.'], [6200, 'Model yazıda her cümlenin rolünü renkle göreceksin.']],
        html: '<div class="ts-izgara4">' + [['Task Response', 'soruya tam cevap'], ['Coherence & Cohesion', 'düzen ve bağlantı'], ['Lexical Resource', 'kelime'], ['Grammatical Range & Accuracy', 'dil bilgisi']].map(function (k, i) { return '<div class="ts-kart ts-pop" style="--t:var(--writing);--g:' + (.3 + i * .5) + 's"><b>' + k[0] + '</b><small>' + k[1] + '</small><i class="ts-band">%25</i></div>'; }).join('') + '</div>' }
    ] },

    speaking: { baslik: 'Speaking 1 dakikada', sahneler: [
      { kos: 'speaking', sure: 9000, alt: [[0, 'Speaking bir sınav görevlisiyle yüz yüze görüşmedir.'], [3000, '11 ile 14 dakika sürer ve kayda alınır.'], [6000, 'Doğru ya da yanlış cevap yok; nasıl konuştuğun ölçülür.']],
        html: '<div class="ts-oda"><div class="ts-kisi ts-pop" ' + g(.3) + '><i>🧑‍💼</i><small>görevli</small></div><div class="ts-masa"></div><div class="ts-kisi ts-pop" ' + g(.7) + '><span class="ts-mini">' + ac('speaking') + '</span><small>sen</small></div><b class="ts-kayit ts-gir" ' + g(3) + '>● kayıt · 11–14 dk</b></div>' },
      { kos: 'speaking', sure: 10500, alt: [[0, 'Part 1: kendin, evin, işin, hobilerin hakkında kısa sorular.'], [3500, 'Part 2: bir konu kartı; 1 dakika hazırlanır, 2 dakika konuşursun.'], [7200, 'Part 3: kartın konusunu daha soyut ve genel tartışırsınız.']],
        html: '<div class="ts-uc ts-parca3">' + [['Part 1', '4–5 dk', 'tanıdık konular', 0.3], ['Part 2', '1 + 2 dk', 'konu kartı: hazırlan, konuş', 3.5], ['Part 3', '4–5 dk', 'soyut tartışma', 7.2]].map(function (p) { return '<div class="ts-kart ts-pop" style="--t:var(--speaking);--g:' + p[3] + 's"><b>' + p[0] + '</b><i class="ts-band">' + p[1] + '</i><small>' + p[2] + '</small></div>'; }).join('') + '</div>' },
      { kos: 'speaking', sure: 9000, alt: [[0, 'Dört ölçüt eşit ağırlıkta:'], [1800, 'akıcılık, kelime, dil bilgisi ve telaffuz.'], [5000, 'Konuşma odasında görevli soruları sesli sorar; sen cevaplarsın.']],
        html: '<div class="ts-izgara4">' + [['Fluency & Coherence', 'akıcılık'], ['Lexical Resource', 'kelime'], ['Grammatical Range & Accuracy', 'dil bilgisi'], ['Pronunciation', 'telaffuz']].map(function (k, i) { return '<div class="ts-kart ts-pop" style="--t:var(--speaking);--g:' + (.3 + i * .4) + 's"><b>' + k[0] + '</b><small>' + k[1] + '</small><i class="ts-band">%25</i></div>'; }).join('') + '</div>' }
    ] }
  };
  /* bilgi metinleri saf veri: test ve sahne aynı kaynağı okur */
  var toplamSure = function (ad) { return FILM[ad].sahneler.reduce(function (a, s) { return a + s.sure; }, 0); };

  /* ---------- oynatıcı ---------- */
  var acikOynatici = null;
  function oynat(ad, secenek) {
    var film = FILM[ad]; if (!film || acikOynatici) return null;
    secenek = secenek || {};
    var onceOdak = D.activeElement, i = 0, t = 0, oynuyor = true, zam = null, son = -1;
    var p = D.createElement('div');
    p.className = 'ts-perde'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); p.setAttribute('aria-label', film.baslik);
    p.innerHTML = '<div class="ts-kutu kagit">' +
      '<div class="ts-ust"><b class="ts-ad">' + esc(film.baslik) + '</b><span class="ts-nokta" aria-hidden="true">' + film.sahneler.map(function () { return '<i></i>'; }).join('') + '</span>' +
        '<span class="ts-dug"><button type="button" data-ts="dur" aria-label="Duraklat">❚❚</button><button type="button" data-ts="kapat" class="ts-atla">Atla ✕</button></span></div>' +
      '<div class="ts-alan"></div>' +
      '<div class="ts-dip"><button type="button" data-ts="geri" aria-label="Önceki sahne">‹</button>' +
        '<div class="ts-konusan"><span class="ts-acadia" aria-hidden="true"></span><p class="ts-altyazi" aria-live="polite"></p></div>' +
        '<button type="button" data-ts="ileri" aria-label="Sonraki sahne">›</button></div>' +
      '<div class="ts-ilerle" aria-hidden="true"><i></i></div></div>';
    D.body.appendChild(p); D.body.classList.add('ts-acik');
    var alan = p.querySelector('.ts-alan'), altyazi = p.querySelector('.ts-altyazi'), acEl = p.querySelector('.ts-acadia'), cubuk = p.querySelector('.ts-ilerle i'), durB = p.querySelector('[data-ts="dur"]');
    if (sakin()) p.classList.add('ts-sakin');
    function sahne(n) {
      i = Math.max(0, Math.min(film.sahneler.length - 1, n)); t = 0; son = -1;
      var s = film.sahneler[i];
      alan.innerHTML = '<div class="ts-s">' + s.html + '</div>';
      acEl.innerHTML = ac(s.kos);
      p.querySelectorAll('.ts-nokta i').forEach(function (el, k) { el.className = k < i ? 'gecti' : k === i ? 'simdi' : ''; });
      p.querySelector('[data-ts="geri"]').disabled = i === 0;
      p.querySelector('[data-ts="ileri"]').disabled = i === film.sahneler.length - 1;
      p.querySelector('.ts-atla').textContent = s.son ? 'Kapat ✕' : 'Atla ✕';
      yaz();
    }
    function yaz() {
      var s = film.sahneler[i], k = -1;
      s.alt.forEach(function (a, j) { if (a[0] <= t) k = j; });
      if (k !== son) { son = k; altyazi.textContent = k >= 0 ? s.alt[k][1] : ''; altyazi.classList.remove('yeni'); void altyazi.offsetWidth; altyazi.classList.add('yeni'); }
      cubuk.style.width = Math.min(100, t / s.sure * 100) + '%';
    }
    function tik() {
      if (!oynuyor) return;
      t += 100; yaz();
      var s = film.sahneler[i];
      if (t >= s.sure) { if (i < film.sahneler.length - 1) sahne(i + 1); else { oynuyor = false; t = s.sure; durum(); } }
    }
    function durum() { p.classList.toggle('ts-durdu', !oynuyor); durB.textContent = oynuyor ? '❚❚' : '▶'; durB.setAttribute('aria-label', oynuyor ? 'Duraklat' : 'Oynat'); }
    function kapat(bitti) {
      clearInterval(zam); D.removeEventListener('keydown', tus, true);
      p.classList.add('ts-cik'); D.body.classList.remove('ts-acik');
      setTimeout(function () { p.remove(); }, sakin() ? 0 : 260);
      acikOynatici = null;
      try { if (onceOdak && onceOdak.focus) onceOdak.focus(); } catch (e) { /* yok */ }
      if (secenek.kapaninca) secenek.kapaninca(bitti);
    }
    function tus(e) {
      if (e.key === 'Escape') { e.preventDefault(); kapat(false); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); sahne(i + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); sahne(i - 1); }
      else if (e.key === ' ' && !(e.target && e.target.tagName === 'BUTTON')) { e.preventDefault(); oynuyor = !oynuyor; durum(); }
      else if (e.key === 'Tab') {   /* odak pencerede kalır */
        var f = [].slice.call(p.querySelectorAll('button:not([disabled])')); if (!f.length) return;
        var a = f.indexOf(D.activeElement);
        if (e.shiftKey && a <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    }
    p.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) { if (e.target === p) kapat(false); return; }
      var k = b.getAttribute('data-ts');
      if (k === 'kapat') kapat(film.sahneler[i].son || i === film.sahneler.length - 1);
      else if (k === 'dur') { oynuyor = !oynuyor; if (oynuyor && t >= film.sahneler[i].sure) sahne(i); durum(); }
      else if (k === 'ileri') sahne(i + 1);
      else if (k === 'geri') sahne(i - 1);
      else if (b.hasAttribute('data-ts-git')) { kapat(true); IE.git(b.getAttribute('data-ts-git')); }
      else if (b.hasAttribute('data-ts-tur')) { kapat(true); setTimeout(tur.basla, sakin() ? 0 : 320); }
    });
    D.addEventListener('keydown', tus, true);
    sahne(0); durum();
    zam = setInterval(tik, 100);
    setTimeout(function () { var f = p.querySelector('.ts-atla'); if (f) f.focus(); }, 30);
    acikOynatici = { kapat: kapat, sahne: function () { return i; }, ileri: function () { sahne(i + 1); }, sure: function () { return t; } };
    return acikOynatici;
  }

  /* ---------- rehberli panel turu ---------- */
  var DURAK = [
    ['yol', 'Yolculuk', 'Bugün nereden devam edeceğini burada görürsün; ben sana bir durak öneririm.'],
    ['tani', 'Tanı', 'Sınavın akışı, band merdiveni ve kısa bir seviye tespiti burada.'],
    ['listening', 'Listening', 'Dört bölümlük denemeler. Kayıt sınavdaki gibi bir kez çalar; sonunda transkriptte cevabın duyulduğu yer işaretli.'],
    ['reading', 'Reading', '60 dakikalık denemeler. Sonunda her cevabın metindeki kanıtını görürsün.'],
    ['task1', 'Writing', 'Task 1 stüdyosu ve Task 2 adım adım: soruyu çözümle, plan kur, model yazıyı incele, kendin yaz.'],
    ['speaking', 'Speaking', 'Konuşma odası: görevli soruları sesli sorar; sonunda dört ölçütte tahmini band.'],
    ['deneme', 'Deneme', 'Dört bölüm arka arkaya, gerçek sınav gibi; sonunda genel band.'],
    ['kelime', 'Kelime', 'Konu konu kelime desteleri ve aralıklı tekrar.'],
    ['karne', 'Karne', 'Gidişatın, zayıf soru tiplerin ve bu haftanın planı. İyi çalışmalar!']
  ];
  var tur = {
    acik: false,
    basla: function () {
      if (tur.acik || acikOynatici) return;
      var hedefler = DURAK.map(function (d) { return [D.querySelector('.sekme [data-ie-git="' + d[0] + '"]'), d]; }).filter(function (x) { return x[0]; });
      if (!hedefler.length) return;
      tur.acik = true; var i = 0, onceOdak = D.activeElement;
      var k = D.createElement('div'); k.className = 'tr-kat'; k.setAttribute('role', 'dialog'); k.setAttribute('aria-modal', 'true'); k.setAttribute('aria-label', 'Panel turu');
      k.innerHTML = '<div class="tr-halka" aria-hidden="true"></div><div class="tr-balon kagit"><span class="tr-acadia" aria-hidden="true">' + ac('hub') + '</span><div><small class="tr-say"></small><b class="tr-bas"></b><p class="tr-metin" aria-live="polite"></p>' +
        '<div class="tr-dug"><button type="button" class="btn sm" data-tr="geri">‹ Geri</button><button type="button" class="btn ana sm" data-tr="ileri">İleri ›</button><button type="button" class="tr-kapat" data-tr="kapat" aria-label="Turu kapat">✕</button></div></div></div>';
      D.body.appendChild(k); D.body.classList.add('ts-acik');
      var halka = k.querySelector('.tr-halka'), balon = k.querySelector('.tr-balon');
      function yerlestir() {
        var el = hedefler[i][0], r = el.getBoundingClientRect(), pad = 6;
        halka.style.cssText = 'left:' + (r.left - pad) + 'px;top:' + (r.top - pad) + 'px;width:' + (r.width + pad * 2) + 'px;height:' + (r.height + pad * 2) + 'px';
        var bw = Math.min(360, W.innerWidth - 24), bx = Math.max(12, Math.min(W.innerWidth - bw - 12, r.left + r.width / 2 - bw / 2));
        balon.style.width = bw + 'px'; balon.style.left = bx + 'px';
        var alt = r.bottom + 16, bh = balon.offsetHeight;
        balon.style.top = (alt + bh < W.innerHeight - 8 ? alt : Math.max(8, r.top - bh - 16)) + 'px';
        balon.style.setProperty('--ok', Math.max(18, Math.min(bw - 18, r.left + r.width / 2 - bx)) + 'px');
      }
      function goster(n) {
        i = Math.max(0, Math.min(hedefler.length - 1, n));
        var d = hedefler[i][1], el = hedefler[i][0];
        try { el.scrollIntoView({ block: 'nearest', inline: 'center', behavior: sakin() ? 'auto' : 'smooth' }); } catch (e) { /* eski tarayıcı */ }
        k.querySelector('.tr-say').textContent = (i + 1) + ' / ' + hedefler.length;
        k.querySelector('.tr-bas').textContent = d[1];
        k.querySelector('.tr-metin').textContent = d[2];
        k.querySelector('[data-tr="geri"]').disabled = i === 0;
        k.querySelector('[data-tr="ileri"]').textContent = i === hedefler.length - 1 ? 'Bitir ✓' : 'İleri ›';
        yerlestir(); setTimeout(yerlestir, sakin() ? 0 : 320);
        k.querySelector('[data-tr="ileri"]').focus();
      }
      function kapat() {
        tur.acik = false; W.removeEventListener('resize', yerlestir); W.removeEventListener('scroll', yerlestir, true); D.removeEventListener('keydown', tus, true);
        k.remove(); D.body.classList.remove('ts-acik');
        var s = IE.durum(); s.tanitim = s.tanitim || {}; s.tanitim.tur = Date.now(); IE.durumYaz(s);
        try { if (onceOdak && onceOdak.focus) onceOdak.focus(); } catch (e) { /* yok */ }
      }
      function tus(e) {
        if (e.key === 'Escape') { e.preventDefault(); kapat(); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); if (i === hedefler.length - 1) kapat(); else goster(i + 1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); goster(i - 1); }
        else if (e.key === 'Tab') { var f = [].slice.call(k.querySelectorAll('button:not([disabled])')), a = f.indexOf(D.activeElement); if (e.shiftKey && a <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f.length - 1) { e.preventDefault(); f[0].focus(); } }
      }
      k.addEventListener('click', function (e) {
        var b = e.target.closest('[data-tr]'); if (!b) return;
        var a = b.getAttribute('data-tr');
        if (a === 'kapat') kapat(); else if (a === 'geri') goster(i - 1); else if (i === hedefler.length - 1) kapat(); else goster(i + 1);
      });
      W.addEventListener('resize', yerlestir); W.addEventListener('scroll', yerlestir, true); D.addEventListener('keydown', tus, true);
      goster(0);
      tur._kapat = kapat;
    }
  };

  /* ---------- sayfalara düğmeler + ilk girişte açılış ---------- */
  var BOLUM_FILM = { listening: 'listening', reading: 'reading', task1: 'task1', task2: 'task2', speaking: 'speaking' };
  var oturumdaAcildi = false;
  function sayfa(e) {
    var d = e.detail || {}, kok = d.kok || D.getElementById('ie'); if (!kok) return;
    if (d.ad === 'yol') {
      var ek = kok.querySelector('.iy-ek');
      if (ek && !ek.querySelector('.ts-davet')) ek.insertAdjacentHTML('afterbegin', '<div class="kagit ts-davet" style="--t:var(--c)"><span class="ts-davet-a" aria-hidden="true">' + ac('hub') + '</span><b>Acadia ile 1 dakikada IELTS</b><span>sınavın akışı, band hesabı, senin yolun</span><span class="ts-davet-d"><button type="button" class="btn ana sm" data-ts-oynat="acilis">▶ İzle</button><button type="button" class="btn sm" data-ts-tur>Panel turu</button></span></div>');
      var s = IE.durum();
      if (!oturumdaAcildi && !(s.tanitim && s.tanitim.acilis) && !D.body.classList.contains('ie-sinav')) {
        oturumdaAcildi = true;
        setTimeout(function () {
          if (acikOynatici || tur.acik || (location.hash && !/^#\/?(yol)?$/.test(location.hash))) return;
          oynat('acilis', { kapaninca: function () { var s2 = IE.durum(); s2.tanitim = s2.tanitim || {}; s2.tanitim.acilis = Date.now(); IE.durumYaz(s2); } });
        }, sakin() ? 100 : 700);
      }
      return;
    }
    var film = BOLUM_FILM[d.ad];
    if (!film || (d.p && d.p.length)) return;   /* yalnız bölümün giriş sayfası (sınav/sonuç ekranında değil) */
    var h = kok.querySelector('h1'); if (!h || kok.querySelector('.ts-1dk')) return;
    var sonraki = h.nextElementSibling && h.nextElementSibling.tagName === 'P' ? h.nextElementSibling : h;
    sonraki.insertAdjacentHTML('afterend', '<button type="button" class="ts-1dk" data-ts-oynat="' + film + '"><span class="ts-1dk-a" aria-hidden="true">' + ac(film === 'task1' || film === 'task2' ? 'writing' : film) + '</span>▶ Bu bölüm 1 dakikada</button>');
  }
  D.addEventListener('ie:sayfa', sayfa);
  D.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ts-oynat]'); if (b && !b.closest('.ts-perde')) { e.preventDefault(); oynat(b.getAttribute('data-ts-oynat')); return; }
    var t = e.target.closest('[data-ts-tur]'); if (t && !t.closest('.ts-perde')) { e.preventDefault(); tur.basla(); }
  });

  IE.sinema = { oynat: oynat, FILM: FILM, toplamSure: toplamSure, acik: function () { return acikOynatici; } };
  IE.tur = tur; IE.tur.DURAK = DURAK;
})();
