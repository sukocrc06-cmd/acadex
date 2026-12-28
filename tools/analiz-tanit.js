/* ==========================================================================
   Acadex Analiz · dört programın arama motoru başlığı ve tanıtım metni (tools/analiz-tanit.js), 26.12.2026
   Kullanan: analiz/{stat,sem,pls,power}/kaynak/birlestir.js → uygula(mod, html). Metin değişirse dört birleştiriciyi de çalıştır.
   Neden: program ekranını JavaScript çizer; betiksiz okuyan arama ve yapay zekâ botları sayfada yalnız menü görüyordu.
   Tanıtım bölümü (#tanit) sayfada DURUR ve programda "Yardım › Program hakkında ve sorular" ile açılır (gizli arama metni değildir);
   JavaScript kapalıysa doğrudan görünür. Yazılan her özellik programda vardır; ücret/yıldız/kullanıcı sayısı iddiası yazılmaz.
   ========================================================================== */
'use strict';
const SITE = 'https://www.acadex.com.tr';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const GIZ = ['Verim nereye gidiyor?', 'Hesap tarayıcınızda yapılır, veri dosyanız sunucuya yüklenmez. Yalnız siz "Buluta kaydet" derseniz proje hesabınıza kaydedilir.'];
const KUR = ['Kurulum gerekiyor mu?', 'Hayır. Güncel bir tarayıcı yeterlidir. İsterseniz telefonunuza ya da bilgisayarınıza uygulama gibi de kurabilirsiniz; sayfayı bir kez açtıktan sonra internetsiz de çalışır.'];
const T = {
  stat: { ad: 'Acadex Stat', baslik: 'Acadex Stat: Türkçe İstatistik Programı (t Testi, ANOVA, Regresyon)', acik: 'Tarayıcıda çalışan Türkçe istatistik programı. 100\'den fazla analiz, SPSS (.sav), Excel ve CSV desteği, APA 7 tablo ve hazır bulgular paragrafı. Kurulum yok.',
    gir: 'Acadex Stat, tarayıcıda çalışan Türkçe bir istatistik programıdır. SPSS (.sav), Excel ve CSV dosyalarını açar, 100\'den fazla analiz yapar, tabloları ve bulgular paragrafını APA 7 biçiminde verir.',
    oz: ['Betimsel istatistik, t testleri, ANOVA, ANCOVA, MANOVA ve tekrarlı ölçümler', 'Mann-Whitney U, Wilcoxon, Kruskal-Wallis, Friedman ve ki-kare testleri', 'Korelasyon, doğrusal ve lojistik regresyon, aracılık ve düzenleyicilik', 'Cronbach alfa, açımlayıcı ve doğrulayıcı faktör analizi, madde tepki kuramı', 'Sağkalım, zaman serisi, karma model, kümeleme, meta-analiz, bibliyometri', 'Test seçici sihirbaz ve varsayım denetçisi; Word ve Excel raporu'],
    ss: [['SPSS dosyamı açabilir miyim?', 'Evet. .sav dosyaları değişken ve değer etiketleriyle birlikte açılır. Excel ve CSV de desteklenir.'], ['Hangi testi seçeceğimi bilmiyorum.', 'Test seçici sihirbaz araştırma sorunuzu ve değişken türünü sorar, verinize bakarak öneride bulunur.'], ['Sonuçlar doğru mu?', 'Hesaplar SciPy, statsmodels ve pingouin sonuçlarıyla otomatik testlerde karşılaştırılır. Ayrıntılar doğruluk sayfasındadır.'], ['Verim nereye gidiyor?', 'Hesap tarayıcınızda yapılır, ham veri sunucuya gitmez. Yapay zekâ açıklaması isterseniz yalnız o tablonun sonuçları gönderilir.'], KUR],
    reh: ['hangi-istatistik-testi', 'bagimsiz-orneklem-t-testi', 'tek-yonlu-anova', 'cronbach-alfa', 'coklu-dogrusal-regresyon'] },
  sem: { ad: 'Acadex SEM', baslik: 'Acadex SEM: Yapısal Eşitlik Modeli ve DFA Programı (Türkçe)', acik: 'Doğrulayıcı faktör analizi ve yapısal eşitlik modelini tarayıcıda çizin, çalıştırın. CFI, TLI, RMSEA, SRMR, AVE, CR ve APA 7 raporu. Türkçe, kurulumsuz.',
    gir: 'Acadex SEM, doğrulayıcı faktör analizi (DFA), yapısal eşitlik modeli ve yol analizi için tarayıcıda çalışan Türkçe bir programdır. Modeli sürükleyip bırakarak çizersiniz; standart yükler, uyum indeksleri ve etkiler diyagramda ve tablolarda gösterilir.',
    oz: ['DFA, yapısal model, yol analizi, gizil büyüme modeli', 'Uyum indeksleri: χ²/sd, CFI, TLI, RMSEA, SRMR; değişiklik indeksleri', 'CR, AVE, HTMT ile geçerlik ve güvenirlik', 'Bootstrap ile dolaylı etkiler, çoklu grup ve ölçme değişmezliği', 'ML, sağlam ML, WLSMV ve Bayes kestirimi; eksik veride FIML', 'PROCESS modelleri; Word ve Excel raporu'],
    ss: [['AMOS projelerimdeki sonuçlarla aynı mı çıkar?', 'Aynı veri, aynı model ve aynı kestirim yöntemiyle (en çok olabilirlik) sonuçlar yuvarlama düzeyinde örtüşmelidir. Motor, lavaan\'ın yayımlanmış sonuçlarıyla ve bağımsız SciPy çözümleriyle sınanır.'], ['lavaan sözdizimi kullanabilir miyim?', 'Evet. Sözdizimini yapıştırınca diyagram kendiliğinden çizilir.'], ['Kaç kişi gerekir?', 'Modelin serbestlik derecesine göre değişir. RMSEA\'ya dayalı güç analizini Acadex Power ile yapabilirsiniz.'], GIZ, KUR],
    reh: ['dogrulayici-faktor-analizi', 'yapisal-esitlik-modeli', 'acimlayici-faktor-analizi', 'araci-degisken-analizi'] },
  pls: { ad: 'Acadex PLS', baslik: 'Acadex PLS: PLS-SEM Programı (Türkçe, Tarayıcıda)', acik: 'PLS-SEM modelini tarayıcıda çizin: yol katsayıları, bootstrap, HTMT, AVE, R², f², PLSpredict, çok gruplu analiz ve APA 7 raporu. Türkçe, kurulumsuz.',
    gir: 'Acadex PLS, varyans tabanlı yapısal eşitlik modellemesi (PLS-SEM) için tarayıcıda çalışan Türkçe bir programdır. Yapıları ve yolları çizersiniz; yükler, ağırlıklar, yol katsayıları ve R² değerleri diyagramın üstünde görünür.',
    oz: ['PLS algoritması ve tutarlı PLS (PLSc); yansıtıcı ve biçimlendirici yapılar', 'Güvenirlik, AVE, HTMT, VIF, R², f², Q²', 'Bootstrap ile anlamlılık, aracılık ve düzenleyicilik', 'PLSpredict, CVPAT, MICOM ve çok gruplu analiz', 'IPMA, FIMIX, NCA, üst düzey yapılar', 'Word ve Excel raporu, APA 7 bulgular metni'],
    ss: [['SmartPLS sonuçlarıyla aynı mı?', 'Motor, SmartPLS 4\'ün yayımlanmış çıktısı ve seminr paketiyle karşılaştırılır; yol katsayıları ve R² üç basamakta aynıdır. Bootstrap rastgele örneklemeye dayandığı için t değerleri çok yakın ama birebir aynı olmaz.'], ['Ne zaman PLS-SEM, ne zaman CB-SEM?', 'Amaç yordama ya da biçimlendirici yapı içeren bir modelse PLS-SEM, kuram doğrulamaysa CB-SEM (Acadex SEM) uygundur.'], ['Kaç kişi gerekir?', 'Ters karekök yöntemiyle en zayıf yolunuza göre hesaplanır. Acadex Power bunu yapar.'], GIZ, KUR],
    reh: ['pls-sem', 'yapisal-esitlik-modeli', 'araci-degisken-analizi', 'duzenleyici-degisken-analizi'] },
  power: { ad: 'Acadex Power', baslik: 'Acadex Power: Örneklem Büyüklüğü Hesaplama ve Güç Analizi (Türkçe)', acik: 'Teziniz için kaç kişi gerekir? 55 testte örneklem büyüklüğü ve güç analizi. Her alanda Türkçe açıklama, güç eğrisi ve hazır yöntem paragrafı. Kurulum yok.',
    gir: 'Acadex Power, örneklem büyüklüğü ve güç analizi için tarayıcıda çalışan Türkçe bir programdır. 55 testte "kaç kişi gerekir?" sorusunu cevaplar, sonucu yöntem bölümüne konacak APA 7 paragrafıyla birlikte verir.',
    oz: ['t, F, χ², z ve kesin testler; korelasyon, regresyon, ANOVA, oranlar', 'A priori, post hoc, duyarlılık, ölçüt ve uzlaşma analizleri', 'SEM (RMSEA), aracılık, PLS-SEM ve eşdeğerlik testleri için güç', 'Her alanın yanında bilgi düğmesi: bu nedir, ne yazmalıyım, örnek, sık hata', 'Etki büyüklüğü hesaplayıcısı ve dönüştürücü; kayıp ve küme düzeltmesi', 'Güç eğrisi, Word ve Excel raporu, tez yöntem bölümü'],
    ss: [['Hangi analiz türünü seçmeliyim?', 'Henüz veri toplamadıysanız "a priori". Sonuç, gereken en az kişi sayısıdır.'], ['Etki büyüklüğünü nereden bulurum?', 'Önce benzer çalışmalardan. "Belirle…" düğmesi ortalama ve standart sapma, t, F ya da R² değerinden hesaplar. Bilgi yoksa Cohen\'in küçük, orta ve büyük ölçütleri kullanılır.'], ['Power Analysis sonuçları doğrulandı mı?', 'Faul ve ark. (2007, 2009) kılavuz ve makalelerindeki yayımlanmış örneklerle karşılaştırılmıştır. Yardım › Doğrulama bu örnekleri tarayıcınızda yeniden hesaplar.'], ['Kaç kişiyle başlamalıyım?', 'Hesaplanan sayı en az geçerli yanıt sayısıdır. Beklediğiniz kayıp oranını "Örneklem düzeltmeleri" bölümüne yazarak ulaşmanız gereken sayıyı bulun.'], KUR],
    reh: ['orneklem-buyuklugu-hesaplama', 'guc-analizi', 'etki-buyuklugu', 'hangi-istatistik-testi'] },
  ekonometri: { ad: 'Acadex Ekonometri', baslik: 'Acadex Ekonometri: Zaman Serisi ve Panel Veri Analizi (Türkçe)', acik: 'Birim kök, eşbütünleşme, ARDL sınır testi, VAR, Granger, GARCH ve panel veri modelleri tarayıcıda. Türkçe arayüz, Türkçe ve İngilizce APA 7 raporu. Kurulum yok.',
    gir: 'Acadex Ekonometri, zaman serisi ve panel veri analizi için tarayıcıda çalışan Türkçe bir programdır. Excel, CSV ve SPSS dosyalarını açar; testleri çalıştırır, tabloları ve bulgular paragrafını APA 7 biçiminde verir.',
    oz: ['Birim kök testleri: ADF, Phillips-Perron, KPSS ve kırılmalı Zivot-Andrews', 'Eşbütünleşme: Engle-Granger, Johansen ve ARDL sınır testi', 'VAR modeli, Granger ve Toda-Yamamoto nedenselliği, etki-tepki, varyans ayrıştırması', 'ARCH-LM testi, GARCH ve GJR-GARCH modelleri, oynaklık öngörüsü', 'Panel veri: sabit ve rastgele etkiler, Hausman, Driscoll-Kraay, Arellano-Bond GMM', 'Panel birim kök (IPS, Fisher, CIPS) ve Dumitrescu-Hurlin nedenselliği', 'Test seçici sihirbaz; Word ve Excel raporu, yöntem bölümü taslağı'],
    ss: [['Nereden başlamalıyım?', 'Zaman serisinde önce birim kök testlerine bakın. Serilerin bütünleşme derecesi, eşbütünleşme ve nedensellik için hangi yöntemin uygun olduğunu belirler. Test seçici sizi adım adım yönlendirir.'], ['Panel verim nasıl düzenlenmeli?', 'Uzun biçimde: her satır bir birimin (firma, ülke) bir dönemi olmalı. Veriniz genişse Veri menüsündeki "Yeniden yapılandır" ile çevirebilirsiniz.'], ['Örneklemim küçük, ARDL yapabilir miyim?', 'Evet. Yayımlanmış sınırlar büyük örneklem içindir; program isterseniz sınırları sizin gözlem sayınız için benzetimle yeniden hesaplar.'], ['Sonuçlar doğru mu?', 'Hesaplar statsmodels, arch, linearmodels ve R paketleriyle (urca, plm) otomatik testlerde karşılaştırılır. Ayrıntılar doğruluk sayfasındadır.'], GIZ, KUR],
    reh: ['hangi-istatistik-testi', 'coklu-dogrusal-regresyon'] },
  convert: { ad: 'Acadex Convert', baslik: 'Acadex Convert: Word, Excel, PDF ve SPSS Dönüştürücü (Ücretsiz)', acik: 'Word, Excel, PDF, PowerPoint, SPSS (.sav) ve kaynakça dosyalarını tarayıcıda dönüştürün. Dosyanız sunucuya yüklenmez. Ücretsiz, Türkçe, kurulumsuz.',
    gir: 'Acadex Convert, belgeleri tarayıcıda dönüştüren ücretsiz ve Türkçe bir araçtır. Word, Excel, PDF, PowerPoint, SPSS ve kaynakça dosyalarını birbirine çevirir; dosyanız bilgisayarınızdan çıkmaz.',
    oz: ['Word, Excel ve PowerPoint dosyasını PDF yapma; eski .doc, .xls ve .ppt dosyalarını açma', 'PDF dosyasını Word, Excel, metin ya da resme çevirme', 'Excel ve CSV verisini etiketli SPSS (.sav) dosyasına, .sav dosyasını Excel\'e çevirme', 'Belgedeki tabloları Excel\'e ya da APA biçimli Word tablosuna aktarma', 'Taranmış PDF ve fotoğraftaki yazıyı Türkçe ve İngilizce okuma', 'RIS, BibTeX ve PubMed kayıtlarından APA 7, MLA 9 ya da ISO 690 kaynakça', 'PDF birleştirme, ayırma, sayfa sıralama ve döndürme'],
    ss: [['Dosyam nereye yükleniyor?', 'Hiçbir yere. Dönüşüm tarayıcınızda yapılır. Yalnız programın kendi dosyaları bilgisayarınıza iner.'], ['İlk dönüşüm neden uzun sürüyor?', 'Word, Excel ve PowerPoint dosyasını PDF yapan motor ilk kullanımda bir kez iner (yaklaşık 41 MB) ve tarayıcınızda saklanır. Sonraki dönüşümler çok daha hızlıdır.'], ['PDF\'den Word\'e çevrilen belge birebir aynı mı olur?', 'Hayır. Metin, başlık, tablo ve resimler aktarılır; karmaşık sayfa düzeni ve çizimler birebir korunmaz. Sonucu aslıyla karşılaştırın.'], ['Ücretli mi, sınırı var mı?', 'Ücretsizdir ve günlük dönüşüm sınırı yoktur. Dosya başına üst sınır 300 MB\'tır; çok büyük dosyalarda bilgisayarınızın belleği belirleyicidir.'], ['Telefonda çalışır mı?', 'PDF, tablo, kaynakça ve metin dönüşümleri çalışır. Word, Excel ve PowerPoint\'i PDF yapmak çok bellek ister; bunun için bilgisayar önerilir.']],
    reh: ['hangi-istatistik-testi', 'cronbach-alfa', 'bagimsiz-orneklem-t-testi'] }
};
const REH = { 'hangi-istatistik-testi': 'Hangi testi seçmeliyim?', 'bagimsiz-orneklem-t-testi': 'Bağımsız örneklem t testi', 'tek-yonlu-anova': 'Tek yönlü ANOVA', 'cronbach-alfa': 'Cronbach alfa', 'coklu-dogrusal-regresyon': 'Çoklu regresyon', 'dogrulayici-faktor-analizi': 'Doğrulayıcı faktör analizi', 'yapisal-esitlik-modeli': 'Yapısal eşitlik modeli', 'acimlayici-faktor-analizi': 'Açımlayıcı faktör analizi', 'araci-degisken-analizi': 'Aracı değişken analizi', 'duzenleyici-degisken-analizi': 'Düzenleyici değişken analizi', 'pls-sem': 'PLS-SEM rehberi', 'orneklem-buyuklugu-hesaplama': 'Örneklem büyüklüğü tablosu', 'guc-analizi': 'Güç analizi nedir?', 'etki-buyuklugu': 'Etki büyüklüğü tablosu' };
const bas = (mod) => { const t = T[mod], url = `${SITE}/analiz/${mod}/`, img = `${SITE}/assets/analiz/og-${mod}.png`;
  const ld = { '@context': 'https://schema.org', '@graph': [{ '@type': 'SoftwareApplication', '@id': url + '#uygulama', name: t.ad, description: t.acik, url, image: img, applicationCategory: 'EducationalApplication', operatingSystem: 'Web tarayıcısı', inLanguage: 'tr-TR', featureList: t.oz, publisher: { '@id': SITE + '/#org' } }, { '@type': 'Organization', '@id': SITE + '/#org', name: 'Acadex', url: SITE + '/', logo: SITE + '/assets/logo.png' }, { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Acadex Analiz', item: SITE + '/analiz/' }, { '@type': 'ListItem', position: 2, name: t.ad, item: url }] }] };
  return `<link rel="canonical" href="${url}">
<link rel="manifest" href="../analiz.webmanifest">
<link rel="apple-touch-icon" href="/assets/analiz/icon-180.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Acadex">
<meta property="og:locale" content="tr_TR">
<meta property="og:title" content="${esc(t.baslik)}">
<meta property="og:description" content="${esc(t.acik)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
<noscript><style>main,.main,.sub,.drawer,.top-right{display:none!important}body{overflow:auto!important;height:auto!important}#tanit[hidden]{display:block!important;max-width:760px;margin:0 auto;padding:32px 24px;font-size:1rem;line-height:1.65}#tanit h2{font-size:1.7rem}#tanit :is(h3,h4){margin-top:1.2em}#tanit ul{padding-left:1.2em}</style></noscript>
`; };
const govde = (mod) => { const t = T[mod]; return `<section id="tanit" hidden aria-label="${esc(t.ad)} hakkında">
<h2>${esc(t.ad)} nedir?</h2>
<p>${esc(t.gir)}</p>
<h3>Neler yapar?</h3>
<ul>${t.oz.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<h3>Sık sorulan sorular</h3>
${t.ss.map(([s, c]) => `<h4>${esc(s)}</h4><p>${esc(c)}</p>`).join('\n')}
<h3>Rehberler</h3>
<ul>${t.reh.map((r) => `<li><a href="../rehber/${r}/">${esc(REH[r])}</a></li>`).join('')}<li><a href="../rehber/">Bütün rehberler</a></li><li><a href="../dogruluk/">Sonuçlar neyle karşılaştırıldı?</a></li></ul>
</section>
`; };
function uygula(mod, html) { const t = T[mod]; let s = html; const bir = (re, y, ad) => { if (!re.test(s)) throw new Error('analiz-tanit: ' + mod + ' sayfasında ' + ad + ' yok'); s = s.replace(re, () => y); };
  bir(/<title>[^<]*<\/title>/, `<title>${esc(t.baslik)}</title>`, 'title'); bir(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(t.acik)}">`, 'description');
  bir(/<style>\/\*CSS\*\//, bas(mod) + '<style>/*CSS*/', 'CSS yeri'); bir(/<script>\/\*JS\*\//, govde(mod) + '<script>/*JS*/', 'JS yeri'); return s; }
module.exports = { T, REH, bas, govde, uygula, SITE };
