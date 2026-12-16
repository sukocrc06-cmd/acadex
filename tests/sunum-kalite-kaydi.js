/* ==========================================================================
   ACADEX — SUNUM: KALİTE KAYDI VE YÖNETMEN DAYANIKLILIĞI
   (tests/sunum-kalite-kaydi.js)

   NEDEN VAR (13.11.2026, veri taraması): canlıda 4 sunum, 24 asetat vardı ve
   ÜÇ ayrı şey bozuktu:

     1) presentations.quality_score / quality_report dört sunumda da BOŞTU.
        Yönetmen (acadia-presentation-director) 0-100 puan ve sorun listesi
        döndürüyor — tek gerçek ölçüm 96/100 idi — ama istemci yanıttaki
        quality alanını atıyordu. Puan ne kaydediliyor ne gösteriliyordu.
     2) Puanı göstermek tek başına yetmez: o 96 puanlı destede
        slide_count_mismatch sorunu vardı. Puan sorunlarla birlikte görünmeli,
        yoksa öğrenci "96 almışım" deyip eksik desteyi öyle bırakır.
     3) Üretimin 4 koşusunun 3'ü düşmüştü (2× AI_SERVICE_UNAVAILABLE,
        1× INCOMPLETE_PLAN). Üç deneme de AYNI modele gidiyordu ve taslak
        eşiği (%75) fazla katıydı.

   Çalıştırma:  node tests/sunum-kalite-kaydi.js
   ========================================================================== */

'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const ink = read('js/acadex-ink.js');
const dir = read('supabase/functions/acadia-presentation-director/index.ts');
const html = read('dashboard.html');

test('KALİTE RAPORU DESTEYE KADAR GELİR (13.11.2026)', () => {
  assert.match(ink, /return \{ title: txt\(pres\.title\), items: out, quality: d && d\.quality/,
    'fromDirector kalite raporunu atıyor');
  assert.match(ink, /plotMeta\.quality = r\.quality \|\| null;/,
    'üretim yolunda kalite plotMeta’ya alınmıyor');
  assert.match(ink, /if \(plotMeta\.quality\) deck\.quality = plotMeta\.quality;/,
    'kalite desteye yazılmıyor');
});

test('KALİTE SUNUMA KAYDEDİLİR (13.11.2026)', () => {
  /* quality_score / quality_report sütunları 20260810 migration'ından beri
     vardı ama kodun hiçbir yerinde yazılmıyordu. */
  assert.match(ink, /row\.quality_score = Math\.max\(0, Math\.min\(100, Math\.round\(d\.quality\.score\)\)\)/,
    'quality_score kaydedilmiyor');
  assert.ok(ink.includes('row.quality_report = d.quality;'), 'quality_report kaydedilmiyor');
  assert.match(ink, /if \(d\.quality && typeof d\.quality\.score === 'number'\)/,
    'kalite yokken de yazmaya çalışıyor (elle yapılan destede alan boş kalmalı)');
});

test('PUAN SORUNLARIYLA BİRLİKTE GÖRÜNÜR (13.11.2026)', () => {
  /* Tek gerçek ölçüm 96/100 "geçti" idi ve aynı anda slide_count_mismatch
     bildiriyordu. Yalnız puan gösterilirse bu sorun görünmez kalır. */
  /* MASTER V3 F1-01: sayısal puan gösterilmez; sorun etiketleri (qi) yine bildirilir */
  assert.match(ink, /extra\.push\('Acadia denetimi — ' \+ qi\.join/, 'sorun etiketleri bildirimde yok');
  assert.doesNotMatch(ink, /Acadia kalite notu ' \+ Math\.round/, 'sayısal puan öğrenciye gösterilmemeli');
  /* 14.11.2026: karşılıklar KALITE_TR'ye taşındı, üretim özeti kaliteYazi ile
     okur — ama sorunlar hâlâ puanın yanında görünmek zorunda. */
  assert.match(ink, /if \(qi\.length\) extra\.push\('Acadia denetimi — ' \+ qi\.join\(', '\)\)/,
    'sorunlar puanın yanında gösterilmiyor');
  for (const k of ['slide_count_mismatch', 'duplicate_titles', 'weak_speaker_notes', 'dense_slides', 'visual_repetition', 'weak_grounding'])
    assert.ok(ink.includes(k + ':'), k + ' için Türkçe karşılık yok (ham anahtar görünür)');
});

test('YÖNETMEN: model şeridi ve yumuşak taslak eşiği (13.11.2026)', () => {
  /* 3 denemenin 3'ü de aynı modele gidiyordu: model meşgulse tekrar denemek
     işe yaramıyordu. Son deneme ayrı kotası olan küçük modele düşer. */
  assert.match(dir, /const lane = \[primary, primary, fallback\]/, 'model şeridi yok');
  assert.match(dir, /model: lane\[attempt\] \|\| primary,/, 'istek hâlâ tek modele gidiyor');
  assert.match(dir, /GROQ_PRESENTATION_MODEL_FALLBACK/, 'yedek model ortam değişkeni yok');
  assert.match(dir, /if \(outlineRaw\.length < Math\.max\(3, Math\.ceil\(slideCount \* 0\.5\)\)\) throw new Error\('INCOMPLETE_PLAN'\)/,
    'taslak eşiği hâlâ %75 — 10 asetatlık istekte 7 başlık gelince üretim tamamen düşer');
});

test('HER ÜRETİM YOLU PUANLANIR (13.11.2026, canlı ölçüm)', () => {
  /* 12.11 akşamı üretilen "Kuramsal Yaklaşımlar ve Hemşirelik Süreci" sunumu
     quality_score'suz kaydedildi ve presentation_generation_runs'a hiç satır
     düşmedi: source_type 'topic' olduğu için akış sunum-research'ten geçti,
     yönetmene hiç uğramadı. Kalite yalnız yönetmen yanıtından okunursa en çok
     kullanılan yolda puan hiç oluşmaz. Çözüm: deste basıldıktan sonra
     yönetmenin 'critique' eylemi (üretim yapmaz) desteyi puanlar. */
  assert.match(ink, /var kaliteOlc = function/, 'hazır desteyi puanlayan yol yok');
  assert.match(ink, /action: 'critique', presentation: \{ title: d\.title \|\| '', slides: sl \}/,
    'critique eylemi çağrılmıyor');
  /* #81 T09: basım ölçümü not/fotoğraf işleri bitince (kaliteSonra → kaliteOlc) */
  assert.match(ink, /if \(mode !== 'append' && !deck\.quality && deck\.slides\.length\) kaliteSonra\(deck\);/,
    'deste basılınca puanlama tetiklenmiyor');
  assert.match(ink, /var kaliteSonra = function \(d\) \{[\s\S]*?fqIsVar\(d\)[\s\S]*?kaliteOlc\(d\);[\s\S]*?setTimeout\(dene, 0\);/, 'basım ölçümü ağ işlerini beklemiyor ya da hiç ölçmüyor');
  assert.match(ink, /if \(!q \|\| typeof q\.score !== 'number' \|\| d !== deck\) \{ paintKalite\(\); return; \}/,
    'yanıt geldiğinde deste değişmiş olabilir — eski puan yeni desteye yazılmamalı');
  // critique üretim yapmaz: yönetmende kaynak yüklemeden önce döner.
  assert.match(dir, /if \(action === 'critique'\)[\s\S]{0,700}const source = await loadSource/,
    'critique kaynak yüklemesinden sonra çalışıyor — gereksiz yere pahalı');
  /* PHASE 4 (26.11.2026, F1): yönetmenin 'generate' puanı has_visual/placeholder ölçmeden hesaplanır; yedek yoldan
     gelen deste ölçülmeden 100 alıyordu (T6). Bu yolda puan nihai DEĞİLDİR: kaynakKalite'ye taşınır, quality boşalır,
     böylece basımda kaliteOlc (critique, ölçümlü) çalışır. Yönetmen yolu değilse (legacy) puan eskisi gibi kalır. */
  assert.match(ink, /plotMeta\.quality = r\.quality \|\| null;[\s\S]{0,900}?\n\s*if \(plotMeta\.yolDir\) \{ plotMeta\.kaynakKalite = plotMeta\.quality; plotMeta\.quality = null; \}/,
    'yönetmen yedeğinin ölçümsüz puanı nihai sayılıyor (F1)');
  assert.ok(ink.includes('plotMeta.yolDir = 1'), 'yönetmen yedeği işaretlenmiyor');
  /* F2: istenen sayı yalnız eksikte ve normalizeDeck eşiğinin (asetat ≥ %75 × sayı, yoksa INCOMPLETE_PRESENTATION) altında gider */
  assert.ok(ink.includes('var adet = ist > uretilen ? Math.min(sl.length + (ist - uretilen), Math.floor(sl.length * 4 / 3)) : sl.length;') && ink.includes('slideCount: adet }'), 'istenen sayı critique’e gitmiyor ya da sınırsız');
  assert.match(dir, /if \(rawSlides\.length < Math\.max\(4, Math\.ceil\(slideCount \* 0\.75\)\)\) throw new Error\('INCOMPLETE_PRESENTATION'\)/,
    'yönetmen eşiği değişti — istemcinin 4/3 sınırı yeniden hesaplanmalı');
  /* Puanlama ve teknik denetim aynı basımda: önce içerik (critique), sonra teknik (D1 tavanı) */
  assert.ok(ink.includes("if (mode !== 'append' && !deck.quality && deck.slides.length) kaliteSonra(deck);      /* #81 T09: notlar/fotoğraf bitince */\n    teknikQA(deck, 'deste');"), 'basılan deste teknik denetlenmiyor');
});

/* --------------------------------------------------------------------------
   14.11.2026 — "Chp 7 Attitudes" destesinin canlı ölçümü. 13 asetat, puan
   boş, iki asetat aynı başlıklı, iki asetat boş görsel çerçevesi, 9 asetatın
   konuşma notu 16-23 kelime. Dördü de ayrı kök sebep:
     a) kaliteOlc yalnız printDeck'ten çağrılıyordu → kütüphaneden açılan
        desteye ulaşan yol yoktu.
     b) quality_report yazılıyor ama fetchDeck hiç okumuyordu → buluttan gelen
        her deste puansız görünüyordu.
     c) kurgu şeridinde tablo/diyagram türü veri olmadan seçilebiliyordu →
        LAY.table "başlık | başlık" yer tutucusunu, LAY.diagram boş kutuyu
        perdeye basıyordu.
     d) AI.note yalnız `ul` maddelerine bakıyordu → tablo/diyagram/alıntı
        asetatlarında şablon cümleye düşüyordu.
   -------------------------------------------------------------------------- */

test('HAZIR DESTE AÇILINCA PUANLANIR (14.11.2026)', () => {
  assert.match(ink, /if \(!deck\.quality && deck\.slides\.length > 2\) kaliteOlc\(deck\);/,
    'kütüphaneden açılan puansız deste ölçülmüyor — printDeck dışında kaliteye ulaşan yol yok');
  assert.ok(ink.includes("var kalBtn = Q('[data-kalite]');"),
    'elle yeniden ölçme düğmesi yok (deste düzenlenince puan bayatlar)');
  assert.match(ink, /deck\.quality = null; deck\.qualityKey = null;\s*\/\* elle istenen ölçüm/,
    'elle ölçüm eski puanı ve parmak izini temizlemiyor — kaliteOlc hemen döner');
  /* #38: engel deste başınadır — bekleyen A ölçümü yeni B destesini kilitlemez */
  assert.match(ink, /if \(kaliteBusy === d\) return;/, 'çift ölçüm engeli yok');
  assert.ok(html.includes('data-kalite='), 'sunum başlığında kalite rozeti yok');
});

test('KAYDEDİLEN KALİTE RAPORU GERİ OKUNUR (14.11.2026)', () => {
  /* quality_report 13.11'de yazılmaya başladı ama fetchDeck yalnız
     presentation_slides çekiyordu: puan buluttan dönmüyordu. */
  assert.match(ink, /select\('quality_report,source_type,source_id,language'\)\.eq\('id', m\.dbId\)/,
    'fetchDeck kalite raporunu çekmiyor — her açılışta boşuna yeniden ölçülür');
  assert.match(ink, /if \(qq && typeof qq\.score === 'number'\) d\.quality = qq;/,
    'rapor desteye yazılmıyor');
  assert.match(ink, /d\.source = pr\.data\.source_type \|\| 'blank'; d\.sourceId = pr\.data\.source_id \|\| null;/,
    'kaynak bağı buluttan dönmüyor — critique sourceType’ı yanlış gider');
});

test('BOŞ GÖRSEL ÇERÇEVESİ BASILMAZ (14.11.2026)', () => {
  assert.match(ink, /var dataKind = function \(s, k\)/, 'veri denetimi yok');
  assert.match(ink, /if \(k === 'table'\) return !!\(s\.data && arr\(s\.data\.rows\)\.some/,
    'tabloda dolu hücre aranmıyor — "başlık | başlık" yer tutucusu geçer');
  assert.match(ink, /if \(k === 'diagram'\) return !!\(s\.data && \(s\.data\.svg \|\| s\.data\.mermaid\)\)/,
    'boş diyagram kutusu geçer');
  /* 26.11.2026: şeritte kilit yerine dönüştürme. Veri gerektiren düzen seçilince maddeler
     dönüştürülür (tablo, grafik, süreç akışı); dönüştürülemiyorsa (ör. sayı yok) seçenek
     aria-disabled kalır ve nedeni yazılır. Boş çerçeve yine basılmaz (aşağıdaki son savunma). */
  assert.match(ink, /if \(d\.k === 'chart' && !var0 && sayiCek\(s\.b\)\.length < 2 && !arr\(s\.els\)\.some\(function \(e\) \{ return e\.type === 'table' && e\.table && tabloGrafik\(e\.table\); \}\)\) return \{ ok: false, neden: 'maddelerde aynı birimden en az iki sayı yok' \};/,
    'sayısız grafik seçilebiliyor (#71: tablo sayıları grafiğe çevrilebiliyorsa seçilir)');
  assert.ok(ink.includes("(n.ok ? '' : ' aria-disabled=\"true\"')") && ink.includes("(n.ok ? '' : '<small>' + X(n.neden) + '</small>')"), 'seçilemeyen düzenin nedeni yazılmıyor');
  // Son savunma: AI veri olmadan o türü döndürse bile basılmaz.
  assert.match(ink, /var kind = s\.k; if \(!dataKind\(s, kind\)\) \{ kind = 'list'; bosCerceve\+\+; \}/,
    'basarken maddeye düşürme yok — AI veri yollamazsa boş çerçeve perdeye çıkar');
  assert.match(ink, /bosCerceve \? ' ' \+ bosCerceve \+ ' asetatın tablo\/diyagram verisi gelmediği için madde düzenine alındı\.' : ''/,
    'düşürme kullanıcıya söylenmiyor');
});

test('KONUŞMA NOTU ASETATIN İÇERİĞİNDEN YAZILIR (14.11.2026)', () => {
  /* Ölçüm: maddeli iki asetatın notu 37 ve 44 kelime, tablo/diyagram/alıntı
     asetatlarının notu 16-23 — hepsi aynı şablon cümle. */
  assert.match(ink, /var t = titleOf\(s\), b = noteBits\(s, t\);/, 'AI.note hâlâ yalnız ul maddelerine bakıyor');
  assert.match(ink, /if \(b\.length\) return b;/, 'madde varken fazladan malzeme toplanıyor');
  assert.match(ink, /if \(!rows\.length\) return;\s+\/\* boş yer tutucu tablo/,
    'boş yer tutucu tablo "tabloda başlık ile başlık karşılaştırılıyor" notunu doğurur');
  assert.match(ink, /b\.push\('şemanın adımları: ' \+ lb\.join\(' → '\)\)/,
    'diyagram düğümleri nota girmiyor');
  assert.match(ink, /e\.text\.length > 24 && e\.text !== skip/,
    'başlığın kendisi nota ikinci kez giriyor (alıntı asetatında başlık = alıntı)');
  assert.match(ink, /var mmdLabels = function/, 'mermaid düğüm adlarını okuyan yol yok');
  /* Alıntı düzeninde tek yazı başlığın kendisi olduğu için ilk tur boş döner;
     "3 sayı"/SWOT/zaman çizelgesinde ise içerik kısa kutulara dağılmıştır. */
  assert.match(ink, /if \(s\.els\.some\(function \(e\) \{ return e\.type === 'h' && e\.text === '“'; \}\)\)/,
    'alıntı asetatı için not yolu yok (başlık = alıntı, b boş kalır)');
  assert.match(ink, /b\.push\('slaytta ' \+ kisa\.slice\(0, 6\)\.join\(', '\) \+ ' var; her birini bir cümleyle açıkla'\)/,
    '3 sayı / SWOT / zaman çizelgesi asetatları hâlâ şablon nota düşüyor');
  /* Canlı ölçüm (14.11.2026, "Chp 7 Attitudes"): tablo asetatı 23 → 53 kelime,
     diyagram 20 → 52, alıntı 23 → 36. Yerel koşu: tests/_not-olcum yoktur,
     ölçüm elle yapıldı; buradaki kilit, malzeme toplayan dalların durması. */
});

test('ÇİFT BAŞLIK YERELDE, ASETAT NUMARASIYLA BULUNUR (14.11.2026)', () => {
  /* Yönetmenin duplicate_titles sorunu hangi asetat olduğunu söylemiyor;
     üstelik Acadia'ya sormadan da bulunabilir. "Chp 7 Attitudes"te kopyalar
     çoğalt (⧉) düğmesiyle elde oluşmuştu, üretimde değil. */
  assert.match(ink, /var ciftBasliklar = function/, 'yerel çift başlık denetimi yok');
  assert.match(ink, /out\.push\(\(seen\[k\] \+ 1\) \+ '\. ve ' \+ \(i \+ 1\) \+ '\. asetat'\)/,
    'çift başlık asetat numarasıyla bildirilmiyor');
  assert.match(ink, /if \(cift\.length\) iss\.unshift\('aynı başlık: ' \+ cift\.join\(', '\)\)/,
    'rozet yerel bulguyu göstermiyor');
  assert.match(ink, /el\.classList\.toggle\('warn', !busy && \(!!iss\.length \|\| !!bayat\)\)/,
    'sorun ya da bayat puan varken rozet uyarmıyor');
  const css = read('css/acadex-ink.css');
  assert.match(css, /\.sx-kal\.warn\{color:/, 'uyarı rozetinin stili yok');
});

test('KALİTE KARŞILIKLARI TEK YERDE (14.11.2026)', () => {
  /* Aynı Türkçe karşılık listesi hem üretim özetinde hem rozette gerekiyordu;
     iki kopya zamanla ayrışır. */
  assert.match(ink, /var KALITE_TR = \{ slide_count_mismatch:/, 'ortak karşılık tablosu yok');
  assert.equal((ink.match(/slide_count_mismatch: 'slayt sayısı/g) || []).length, 1,
    'karşılık tablosu iki yerde kopyalanmış');
  assert.match(ink, /var qi = kaliteYazi\(kq\);/, 'üretim özeti ortak tabloyu kullanmıyor');
});

/* --------------------------------------------------------------------------
   14.11.2026 (ikinci tur) — "Yazılımın Tarihsel Gelişimi" destesi: 10 asetat,
   görsel diye sadece bir çizgi grafiği ve bir zaman çizelgesi, hiç fotoğraf
   yok. Altı ayrı kök sebep çıktı:
     a) Puan 44/100 görünüyordu ama o puan BİR ÖNCEKİ desteye aitti: aynı
        kayda yeni üretim basılırken printDeck'in `!deck.quality` koşulu
        tutmuyordu. Kanıt: raporda weak_grounding vardı, oysa yönetmen
        sourceType 'topic' iken o ölçütü hiç uygulamıyor.
     b) Ölçümden sonra deste değişince puan bayatlıyor, bunu söyleyen yok.
     c) autoPhotos'un alt metin süzgeci TERS çalışıyordu: yalnız konu
        İngilizceye çevrilebildiğinde (aramanın en isabetli olduğu durumda)
        devreye giriyor ve her şeyi atıyordu; çeviri başarısızken (Türkçe
        arama, alakasız sonuç riski) hiç süzmüyordu.
     d) Fotoğraf adaylığı eşiği "≤3 madde ve <170 karakter"di; bu destenin en
        kısa madde asetatı 174 karakterdi, 4 karakterle elendi ve tek aday
        kapak kaldı.
     e) Fotoğraf hiç konmazsa sessizce vazgeçiliyordu; "fotoğraf öner"
        işaretliyken kullanıcı nedenini bilmiyordu.
     f) LAY.time her zaman 4 durak çiziyordu; araştırma 3 adım döndürünce
        4. durakta soluk italik "4. adım" yazısı perdeye çıkıyordu.
   Ayrıca titleOf alıntı asetatında alıntının kendisini başlık sanıyordu.
   -------------------------------------------------------------------------- */

test('ESKİ PUAN YENİ DESTEYE YAPIŞMAZ (14.11.2026)', () => {
  assert.match(ink, /if \(mode !== 'append'\) deck\.quality = plotMeta\.quality \|\| null;/,
    'yeniden üretimde eski puan temizlenmiyor — açılışta ölçülen puan yeni destenin üstünde kalır');
  assert.match(ink, /else if \(plotMeta\.quality\) deck\.quality = plotMeta\.quality;/,
    'ekleme kipinde var olan puan korunmalı');
  /* PHASE 4: üretim yolu da puan gibi yeni basımda sıfırlanır (eski destenin "yedek yol" uyarısı yeni desteye geçmez),
     ekleme kipinde korunur. Hesaba giden puan etkin puandır; açılışta İÇERİK puanı geri okunur — tavanlı (≤ 59) etkin
     puan içerik puanı sanılıp düzeltilmiş destede kalmaz. */
  assert.match(ink, /if \(mode !== 'append'\) \{ if \(plotMeta\.yol && plotMeta\.yol\.k\) deck\.yol = \{[^\n]*\}; else delete deck\.yol; \}/,
    'eski üretim yolu yeni desteye yapışıyor');
  assert.ok(ink.includes('row.quality_score = Math.max(0, Math.min(100, Math.round(et.score))); row.quality_report = teknikRapor(d, tq) || d.quality;'), 'etkin puan kaydedilmiyor');
  assert.match(ink, /if \(qq && qq\.icerik && typeof qq\.icerik\.score === 'number'\) \{[^\n]*qi\.score = qq\.icerik\.score;[^\n]*d\.quality = qi; \}/,
    'açılışta etkin puan içerik puanı sanılıyor');
});

test('BAYAT PUAN BAYAT DİYE GÖRÜNÜR (14.11.2026)', () => {
  assert.match(ink, /var deckKey = function \(d\)/, 'ölçüm anının parmak izi yok');
  assert.match(ink, /\(sl\.lay \|\| ''\) \+ ':' \+ titleOf\(sl\) \+ ':' \+ String\(sl\.notes \|\| ''\)\.length/,
    'parmak izi puanı belirleyen şeyleri (düzen, başlık, not uzunluğu) kapsamıyor');
  /* #81 T09: parmak izi gönderilen desteden (istekten önce) alınır, yanıt anındakinden değil */
  assert.match(ink, /var key0 = deckKey\(d\);[^\n]*\n\s*fn\('acadia-presentation-director'/, 'parmak izi istekten önce alınmıyor');
  assert.match(ink, /d\.quality = q; d\.qualityKey = key0;/, 'ölçümde parmak izi saklanmıyor');
  assert.match(ink, /var bayat = has && deck\.qualityKey && deck\.qualityKey !== deckKey\(deck\);/,
    'bayatlık hesaplanmıyor');
  assert.match(ink, /\(bayat \? ' · bayat' : ''\)/, 'rozet bayatlığı göstermiyor');
  assert.match(ink, /if \(d\.quality\) d\.qualityKey = deckKey\(d\);/,
    'buluttan dönen puana parmak izi hesaplanmıyor — sonraki düzenlemeler bayat görünmez');
});

test('FOTOĞRAF SÜZGECİ DOĞRU YÖNDE (14.11.2026)', () => {
  /* Eski kod: `if (en && kw.length) ph = ph.filter(...)` — İngilizce karşılık
     BULUNDUĞUNDA süzüyordu. Doğrusu: bulunduğunda arama zaten konulu, uyan yoksa
     ilk sonuçlar kullanılır; bulunamadığında yalnız kapağa konur. */
  /* Phase 2 (26.11.2026): alakası ölçülemeyen ya da konuyla sözcük paylaşmayan fotoğraf hiç konmaz (yüzde doldurmak için alakasız görsel yok). */
  assert.ok(!/ph = hit\.length \? hit : all;/.test(ink), 'alt metni konuya uymayan fotoğraf yine konuyor');
  assert.match(ink, /if \(!ceviriYok\) ph = all\.filter\(function \(p\) \{ var alt = String\(p\.alt \|\| ''\)\.toLowerCase\(\); return kw\.some/, 'alt metin süzgeci yok');
  assert.match(ink, /var ph = \[\], ceviriYok = !\(en && kw\.length\);/, 'çeviri yokken alaka ölçülmeden fotoğraf konuyor');
});

test('FOTOĞRAF ADAYLIĞI VE SESSİZ VAZGEÇME (14.11.2026)', () => {
  assert.match(ink, /if \(!\/\^\(list\|quote\)\$\/\.test\(sl\.lay \|\| ''\)\) return false;/,
    'fotoğraf yeri olan alıntı düzeni aday değil');
  /* Zaman çizelgesi, grafik, tablo ve diyagramın kendisi görseldir; üstlerine
     fotoğraf konması asetatı bozar. Düzen adına değil, asetatta görsel öğe
     olup olmadığına bakılır — elle eklenmiş fotoğrafı da kapsar. */
  assert.match(ink, /var GORSEL = \/\^\(img\|chart\|table\|mmd\|math\|viz\)\$\/;/,
    'görsel öğe listesi yok');
  assert.match(ink, /if \(sl\.v \|\| sl\.els\.some\(function \(e\) \{ return GORSEL\.test\(e\.type\); \}\)\) return false;/,
    'görseli olan asetat fotoğraf adayı olmaktan çıkmıyor');
  assert.match(ink, /\.filter\(Boolean\)\.length <= 4 && t\.length < 260;/,
    'eşik hâlâ ≤3 madde / <170 karakter — 10 asetatlık destede tek aday kalıyor');
  // Her çıkış yolu kullanıcıya bir şey söylemeli.
  for (const m of ['Unsplash’te bu konuya uygun fotoğraf bulunamadı',
                   'Fotoğraf için uygun asetat bulamadım',
                   'Fotoğraf yerleştirilemedi',
                   'Fotoğraf arama anahtarı tanımlı değil',
                   'Fotoğraf araması şu an yapılamadı'])
    assert.ok(ink.includes(m), 'sessiz vazgeçme: "' + m + '" bildirimi yok');
  assert.ok(ink.includes('Konu İngilizceye çevrilemediği için fotoğrafların konuya uyduğunu doğrulayamadım'),
    'çeviri yokken fotoğraf konmamasının nedeni söylenmiyor');
});

test('ZAMAN ÇİZELGESİ: GELEN ADIM KADAR DURAK (14.11.2026)', () => {
  assert.match(ink, /var n = b && b\.length \? Math\.min\(6, b\.length\) : 4, off = \(4 - n\) \* 100,/,      /* #85: 6 olaya kadar (5–6'da eşit aralık) */
    'durak sayısı hâlâ sabit 4 — 3 adımlık çizelgede "4. adım" yer tutucusu perdeye çıkar');
  assert.match(ink, /for \(var i = 0; i < n; i\+\+\) \{ var cx0 = [^;]+; out\.push\(E\('ellipse', n > 4 \? cx0 - 14 : 104 \+ off \+ i \* 200/,
    'duraklar ortalanmıyor');
  // Hiç adım yokken 4 yer tutucu kalmalı: boş asetata bu düzeni elle seçmenin yolu o.
  assert.match(ink, /text: \(i \+ 1\) \+ '\. adım', size: fs, align: 'center', muted: true/,
    'elle kurulan destede yer tutucu duraklar kalkmış');
});

test('ALINTI ASETATININ BAŞLIĞI ALINTI DEĞİLDİR (14.11.2026)', () => {
  /* LAY.quote: h “ · h alıntı · mark · t konu. titleOf ilk uzun h'yi
     döndürdüğü için presentations.title alıntı metni oluyordu. */
  assert.match(ink, /if \(s\.lay === 'quote'\) \{ for \(var j = 0; j < s\.els\.length; j\+\+\) if \(s\.els\[j\]\.type === 't' && !s\.els\[j\]\.muted/,
    'alıntı asetatında başlık hâlâ alıntının kendisi');
  assert.match(ink, /var alt1 = function \(x\) \{ var m = String\(x\)\.match/,
    'özel adla başlayan madde notta küçültülüyor ("richard Stallman")');
  assert.match(ink, /if \(\/\^\[A-ZÇĞİÖŞÜ\]\{2,\}\/\.test\(x\) \|\| \(m && \/\^\[A-ZÇĞİÖŞÜ\]\/\.test\(m\[2\]\)\)\) return String\(x\);/,
    'kısaltma (IBM, GNU) ve iki büyük harfli ad kalıbı korunmuyor');
});

summary();
