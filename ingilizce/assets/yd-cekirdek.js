/* ==========================================================================
   ACADINGO · YDS paneli çekirdeği (assets/yd-cekirdek.js), 16.12.2026
   Tek sayfa: ingilizce/yds.html (tema: optik form atölyesi). Rotalar (#adres):
     #form                  ana ekran: 80 balonluk optik form = ilerleme, hedef, günün planı → yd-form.js
     #tani                  YDS'yi tanı: dağılım, süre planı, puanlama                   → yd-tani.js
     #lab[/<tip>[/<n>]]     10 soru tipi laboratuvarı (strateji + pratik + çözüm)       → yd-lab.js
     #deneme[/<id>/<kip>[/<n>]]  80 soru · 180 dk deneme, optik form, inceleme         → yd-deneme.js
     #kelime[/…]            kelime stüdyosu (desteler, Leitner, phrasal)                → yd-kelime.js
     #dilbilgisi[/<konu>]   dil bilgisi haritası                                         → yd-kelime.js
     #karne                 puan geçmişi, tip isabeti, haftalık plan                     → yd-karne.js
   İçerik Supabase'den (yds_icerik, 20261217_yds.sql): yalnız YDS paketi olan hesap okur.
   Cevaplar yds_anahtar(id) ile: denemede ancak sınav bitince, laboratuvarda ilk kontrolde.
   İlerleme ACX.ls 'yds' (localStorage acx.ing.yds) + hesap (yds_ilerleme_*; 'guncel' yeni olan kazanır).
   Puan: doğru × 1,25 (yanlış götürmez). Kurumların istediği eşikler ilana göre değişir:
   panel eşik söylemez, öğrencinin seçtiği hedefi kullanır.
   ========================================================================== */
(function () {
  'use strict';
  var W = window, D = document, A = W.ACX || {};
  var esc = A.esc || function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ---------- ÖSYM düzeni (2026) ve soru tipleri ---------- */
  var DUZEN = [[1, 6, 'kelime'], [7, 16, 'dilbilgisi'], [17, 26, 'cloze'], [27, 36, 'tamamlama'], [37, 42, 'ceviri'], [43, 62, 'okuma'], [63, 67, 'diyalog'], [68, 71, 'anlam'], [72, 75, 'paragraf'], [76, 80, 'bozan']];
  var TIP = {
    kelime: { ad: 'Kelime', kisa: 'KEL', renk: '#E3A80F', sn: 45, ikon: 'Aa',
      soru: 'Cümledeki boşluğa uygun sözcük ya da ifade',
      adim: ['Seçeneklere bakmadan cümleyi oku; boşluğa Türkçe bir sözcük koy.', 'Boşluğun çevresindeki ipucunu bul: edat (to, of, for), zıtlık (although), neden (because).', 'Tür eşle: boşluğa isim mi, fiil mi, sıfat mı, zarf mı lazım?', 'Kalıp kontrolü: "pose a threat", "be vulnerable to" gibi birlikte gelen sözcükler.'],
      tuzak: ['Anlamı yakın ama edatı uymayan sözcük (accustomed to / vulnerable to).', 'Olumsuz zarflar (hardly, barely) cümlenin yönünü tersine çevirir.'],
      sinyal: ['although', 'despite', 'due to', 'on the grounds that', 'as a result'] },
    dilbilgisi: { ad: 'Dil bilgisi', kisa: 'DB', renk: '#2D5BD3', sn: 60, ikon: '⚙',
      soru: 'Zaman, bağlaç, edat, yapı',
      adim: ['Önce zaman ifadesini bul: since, by the time, over the past, next year.', 'Boşluktan sonrasına bak: cümle mi (özne + fiil) geliyor, isim mi?', 'Özne eylemi yapabiliyor mu? Yapamıyorsa edilgen (be + V3).', 'Seçenekleri tek tek boşluğa koyup zaman uyumunu dene.'],
      tuzak: ['although + cümle / despite + isim karışıklığı.', 'Virgüllü sıfat cümleciğinde that kullanılmaz.'],
      sinyal: ['since', 'by the time', 'not until', 'had', 'whose', 'unless'] },
    cloze: { ad: 'Cloze test', kisa: 'CLZ', renk: '#0F8582', sn: 75, ikon: '¶',
      soru: 'Parçadaki numaralı boşluklar',
      adim: ['Parçayı baştan sona bir kez oku; konuyu ve zaman çizgisini belirle.', 'Her boşlukta önceki ve sonraki cümleye bak: bağlaçlar iki cümle arasındaki ilişkiyi kurar.', 'Zaman sorularında parçanın genel zamanına uy (geçmiş anlatı mı, genel gerçek mi?).', 'Edat boşluklarında fiil + edat kalıbını hatırla (responsible for, respond by).'],
      tuzak: ['Yalnız boşluğun bulunduğu cümleye bakmak: bağlaç sorusu önceki cümleyle çözülür.', 'Aynı anlamlı iki bağlaçtan yapıya uymayanı (despite + cümle) seçmek.'],
      sinyal: ['however', 'conversely', 'as a result', 'given that', 'whereas'] },
    tamamlama: { ad: 'Cümle tamamlama', kisa: 'TAM', renk: '#8A5CF6', sn: 90, ikon: '…',
      soru: 'Yarım cümleyi tamamlayan ifade',
      adim: ['Verilen yarıdaki bağlacı bul ve ilişkiyi Türkçe söyle (… rağmen, … için, … ınca).', 'Zaman uyumunu kontrol et: geçmiş + geçmiş, had + would have, unless + will.', 'Zamir ve özne uyumu: "it", "they" kimi gösteriyor?', 'Kalıp eşleri: so … that, such … that, not only … but also, the more … the more.'],
      tuzak: ['Dil bilgisi doğru ama anlam ilişkisi ters seçenek.', 'İki yarıyı ayrı ayrı doğru ama birbirine bağlanmayan seçenek.'],
      sinyal: ['although', 'unless', 'so that', 'hardly … when', 'had … been'] },
    ceviri: { ad: 'Çeviri', kisa: 'ÇEV', renk: '#C93B2B', sn: 120, ikon: '⇄',
      soru: 'İngilizce ↔ Türkçe en yakın anlam',
      adim: ['Kaynak cümleyi parçala: ana fiil, zaman, özne, yan cümleler.', 'Ayırt edici öğeleri işaretle: sayılar, olumsuzluk, modal (may, must), karşılaştırma.', 'Her seçenekte bu öğeleri sırayla ara; tutmayanı ele.', 'Kalan iki seçenekte vurgu ve neden-sonuç yönünü karşılaştır.'],
      tuzak: ['"en az" ↔ "en fazla", "may" ↔ "kesinlikle" gibi küçük ama anlamı değiştiren farklar.', 'Aynı sözcükleri kullanan ama neden-sonucu ters kuran seçenek.'],
      sinyal: ['at least', 'only after', 'not only', 'despite', 'it is estimated'] },
    okuma: { ad: 'Okuma', kisa: 'OKU', renk: '#2C7A4B', sn: 150, ikon: '📖',
      soru: 'Parçaya göre sorular',
      adim: ['Önce soruları oku; ne aradığını bil.', 'Parçayı paragraf paragraf oku, her paragrafın ana fikrini kenara yaz.', 'Cevabı parçada bul: seçenek metindeki cümlenin eşanlamlı söylenişidir.', 'Ana fikir sorusunda giriş ve son cümleye bak; ayrıntıyı ana fikir sanma.'],
      tuzak: ['Parçada geçen sözcükleri taşıyan ama söyleneni değiştiren seçenek.', '"always, never, all" gibi aşırı genellemeler.'],
      sinyal: ['according to the passage', 'it can be inferred', 'NOT mentioned', 'main idea', 'attitude'] },
    diyalog: { ad: 'Diyalog', kisa: 'DİY', renk: '#DD5A36', sn: 90, ikon: '💬',
      soru: 'Konuşmanın boş bırakılan kısmı',
      adim: ['Boşluktan SONRAKİ satırı oku: cevap çoğu zaman oradan çözülür.', 'Sonraki satırda tepki sözcüğü ara: "That\'s a pity", "Exactly", "Yes, here it is".', 'Soru varsa soru türüne uygun yanıt (How long → süre).', 'Ton ve konu tutarlılığını kontrol et.'],
      tuzak: ['Yalnız önceki satıra uyan, sonrakiyle çelişen seçenek.', 'Konu doğru ama tepkinin yönü (olumlu/olumsuz) yanlış.'],
      sinyal: ['That\'s a pity', 'Exactly', 'Then', 'Don\'t worry', 'You\'re right'] },
    anlam: { ad: 'Anlamca en yakın', kisa: 'ANL', renk: '#1A6FA8', sn: 100, ikon: '≈',
      soru: 'Verilen cümleye anlamca en yakın cümle',
      adim: ['Cümleyi kısa bir Türkçe özetle: kim, ne yaptı, ne zaman, ne kadar?', 'Kalıbı çöz: had it not been for, no other … as, not until … that.', 'Her seçenekte zamanı, olumluluk/olumsuzluğu ve dereceyi karşılaştır.', 'Anlamı daraltan ya da genişleten seçeneği ele.'],
      tuzak: ['Aynı sözcükleri kullanıp anlamı tersine çeviren seçenek.', '"almost", "by far" gibi derece sözcüklerini atlamak.'],
      sinyal: ['nowhere near', 'by far', 'had it not been for', 'not until', 'rather than'] },
    paragraf: { ad: 'Paragraf tamamlama', kisa: 'PRG', renk: '#B5832A', sn: 120, ikon: '▤',
      soru: 'Paragraftaki boşluğa uygun cümle',
      adim: ['Boşluğun yerine bak: baş (genel giriş), orta (köprü), son (sonuç).', 'Boşluktan sonraki cümledeki bağlantıları bul: "this", "these", "they", "as a result".', 'Seçenek konudan sapıyor mu? Konuyla ilgili ama odak dışı cümleyi ele.', 'Seçeneği boşluğa koyup paragrafı baştan sona bir kez daha oku.'],
      tuzak: ['Paragraftaki bir sözcüğü tekrar eden ama akışı bozan cümle.', 'Girişte çok dar (ayrıntı) bir cümle seçmek.'],
      sinyal: ['As a result', 'For this reason', 'These', 'However', 'Together'] },
    bozan: { ad: 'Anlamı bozan cümle', kisa: 'BZN', renk: '#7A4E9C', sn: 100, ikon: '✂',
      soru: 'Akışı bozan cümle',
      adim: ['İlk iki cümleden konuyu ve odak noktasını çıkar.', 'Her cümlenin bir öncekine nasıl bağlandığına bak (zamir, bağlaç, tekrar).', 'Aynı konuyu farklı bir yönden anlatan cümleye dikkat: konu aynı, odak farklı.', 'Şüphelendiğin cümleyi çıkar; kalanlar pürüzsüz okunuyorsa doğru.'],
      tuzak: ['Paragrafta geçen bir sözcüğü (ipek, Fleming) taşıdığı için ilgili sanılan cümle.', 'İlk cümlenin de bozan olabileceğini unutmak.'],
      sinyal: ['this', 'these', 'also', 'however', 'for example'] }
  };
  var SIRA = ['kelime', 'dilbilgisi', 'cloze', 'tamamlama', 'ceviri', 'okuma', 'diyalog', 'anlam', 'paragraf', 'bozan'];
  function tipAna(t) { return String(t || '').indexOf('ceviri') === 0 ? 'ceviri' : t; }
  function tipAralik(t) { for (var i = 0; i < DUZEN.length; i++) if (DUZEN[i][2] === t) return DUZEN[i]; return null; }
  function tipSay(t) { var a = tipAralik(t); return a ? a[1] - a[0] + 1 : 0; }
  function noTip(no) { for (var i = 0; i < DUZEN.length; i++) if (no >= DUZEN[i][0] && no <= DUZEN[i][1]) return DUZEN[i][2]; return null; }
  var HARF = ['A', 'B', 'C', 'D', 'E'];

  /* ---------- puanlama (saf) ---------- */
  function puan(dogru) { return Math.round((+dogru || 0) * 125) / 100; }      /* doğru × 1,25 */
  function puanYaz(p) { return p == null ? '—' : (+p).toFixed(2).replace('.', ',').replace(/,00$/, ''); }
  /* sorular + anahtar + cevaplar → ayrıntı (tip başına doğru/yanlış/boş) */
  function puanla(sorular, anahtar, cevap) {
    var s = { dogru: 0, yanlis: 0, bos: 0, toplam: sorular.length, tip: {}, soru: {} };
    sorular.forEach(function (q) {
      var t = tipAna(q.tip), ver = cevap[q.no] || null, dog = anahtar.cevap[q.no];
      s.tip[t] = s.tip[t] || { d: 0, y: 0, b: 0, n: 0 };
      var r = !ver ? 'b' : ver === dog ? 'd' : 'y';
      s.tip[t].n++; s.tip[t][r]++;
      if (r === 'd') s.dogru++; else if (r === 'y') s.yanlis++; else s.bos++;
      s.soru[q.no] = { ver: ver, dogru: dog, r: r, tip: t };
    });
    s.puan = puan(s.dogru);
    return s;
  }
  /* tip isabeti: laboratuvar + deneme geçmişinden (son 40 cevap ağırlıklı) */
  function tipIsabet(st) {
    var o = {}; SIRA.forEach(function (t) { o[t] = { d: 0, n: 0 }; });
    Object.keys(st.lab || {}).forEach(function (id) {
      var c = (st.lab[id] || {}).cozum || {}; Object.keys(c).forEach(function (no) { var x = c[no]; if (!x || !x.tip) return; var t = tipAna(x.tip); if (!o[t]) return; o[t].n++; if (x.ok) o[t].d++; });
      var lt = id.replace(/^lab-/, ''); if (o[lt]) (st.lab[id].gecmis || []).slice(-2).forEach(function (g) { o[lt].n += g.n || 0; o[lt].d += g.d || 0; });   /* "baştan çöz" öncesi turlar */
    });
    Object.keys(st.deneme || {}).forEach(function (id) { (st.deneme[id].gecmis || []).slice(-3).forEach(function (g) { Object.keys(g.tip || {}).forEach(function (t) { if (!o[t]) return; o[t].n += g.tip[t].n; o[t].d += g.tip[t].d; }); }); });
    SIRA.forEach(function (t) { o[t].oran = o[t].n ? o[t].d / o[t].n : null; });
    return o;
  }
  /* tahmini puan: son deneme varsa o; yoksa tip isabetlerinden (en az 5 tipte veri) */
  function tahmin(st) {
    var son = null;
    Object.keys(st.deneme || {}).forEach(function (id) { (st.deneme[id].gecmis || []).forEach(function (g) { if (!son || g.t > son.t) son = g; }); });
    var is = tipIsabet(st), veriTip = SIRA.filter(function (t) { return is[t].n >= 3; });
    var tah = null;
    if (veriTip.length >= 5) {
      var d = 0; SIRA.forEach(function (t) { var o = is[t].oran != null && is[t].n >= 3 ? is[t].oran : ortalama(); d += o * tipSay(t); });
      tah = puan(Math.round(d));
    }
    function ortalama() { var t = 0, n = 0; veriTip.forEach(function (x) { t += is[x].oran; n++; }); return n ? t / n : 0; }
    return { puan: son ? son.puan : tah, kaynak: son ? 'deneme' : tah != null ? 'tip' : null, son: son, isabet: is, veriTip: veriTip.length };
  }

  /* ---------- ilerleme ---------- */
  var ls = A.ls || { al: function (k, v) { return v; }, yaz: function () {} };
  function durum() {
    var s = ls.al('yds', null);
    if (!s || s.v !== 1) s = { v: 1 };
    ['lab', 'deneme', 'kelime', 'gunluk', 'tanitim', 'dilbilgisi'].forEach(function (k) { s[k] = s[k] || {}; });
    s.hedef = s.hedef || { puan: null, tarih: null };
    return s;
  }
  function durumYaz(s) { s.guncel = Date.now(); ls.yaz('yds', s); if (YD.senk) YD.senk.planla(); }
  function gunAnahtar(d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  /* bugün çözülen soru sayısı + seri (art arda gün) */
  function gunlukEkle(s, n) { var k = gunAnahtar(); s.gunluk[k] = (s.gunluk[k] || 0) + (n || 1); }
  function seri(s, bugun) {
    var g = s.gunluk || {}, d = bugun ? new Date(bugun) : new Date(), n = 0;
    if (!g[gunAnahtar(d)]) d.setDate(d.getDate() - 1);   /* bugün henüz çalışılmadıysa dünden say */
    while (g[gunAnahtar(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function kalanGun(tarih, simdi) { if (!tarih) return null; var t = new Date(tarih + 'T09:00:00'), b = simdi ? new Date(simdi) : new Date(); return Math.ceil((t - b) / 864e5); }

  /* ---------- hesapla eşitleme (yds_ilerleme): 'guncel' zamanı büyük olan kazanır ---------- */
  var senk = { son: 0, hata: null, zaman: null, bekliyor: false };
  senk.indir = async function () {
    var sb = istemci(); if (!sb) return false;
    try {
      var r = await sb.rpc('yds_ilerleme_al'); if (r.error) { senk.hata = r.error.message; return false; }
      var uzak = r.data && r.data.veri, yerel = ls.al('yds', null);
      senk.hata = null; senk.son = Date.now();
      if (uzak && uzak.v === 1 && (uzak.guncel || 0) > ((yerel && yerel.guncel) || 0)) { ls.yaz('yds', uzak); return true; }
      if (yerel && yerel.guncel && (!uzak || (uzak.guncel || 0) < yerel.guncel)) senk.yaz();
    } catch (e) { senk.hata = 'ag'; }
    return false;
  };
  senk.yaz = async function () {
    var sb = istemci(), s = ls.al('yds', null); if (!sb || !s || !s.guncel) return;
    try { var r = await sb.rpc('yds_ilerleme_yaz', { p_veri: s }); senk.hata = r.error ? r.error.message : null; if (!r.error) senk.son = Date.now(); }
    catch (e) { senk.hata = 'ag'; }
    senk.bekliyor = false;
  };
  senk.planla = function () { senk.bekliyor = true; clearTimeout(senk.zaman); senk.zaman = setTimeout(senk.yaz, 3000); };

  var YD = W.YD = {
    esc: esc, DUZEN: DUZEN, TIP: TIP, SIRA: SIRA, HARF: HARF, tipAna: tipAna, tipAralik: tipAralik, tipSay: tipSay, noTip: noTip,
    puan: puan, puanYaz: puanYaz, puanla: puanla, tipIsabet: tipIsabet, tahmin: tahmin,
    durum: durum, durumYaz: durumYaz, gunAnahtar: gunAnahtar, gunlukEkle: gunlukEkle, seri: seri, kalanGun: kalanGun,
    icerik: [], yuklendi: false, hata: null, sayfa: {}, anahtarlar: {}, senk: senk
  };
  W.addEventListener('pagehide', function () { if (senk.bekliyor) senk.yaz(); });
  function istemci() { try { return supabaseClient; } catch (e) { return null; } }
  var yukleniyor = null;
  YD.yukle = function () {
    if (yukleniyor) return yukleniyor;
    yukleniyor = (async function () {
      var sb = istemci();
      try {
        if (!sb) throw new Error('istemci');
        /* 18.12.2026: 30 deneme × 80 soru ~1,5 MB; denemelerin yalnız künyesi (meta) gelir, sorular açılınca (YD.denemeVeri) */
        /* 21.12.2026: kelime hazinesi (3.000+ kart) da aynı yol: kelime-1 dışındaki kelime satırlarının yalnız künyesi (YD.kelimeVeri) */
        var r = await sb.from('yds_icerik').select('id,bolum,baslik,sira,veri').eq('aktif', true).neq('bolum', 'deneme').or('bolum.neq.kelime,id.eq.kelime-1').order('sira', { ascending: true });
        if (r.error) throw r.error;
        var dn = await sb.from('yds_icerik').select('id,bolum,baslik,sira,meta:veri->meta').eq('aktif', true).in('bolum', ['deneme', 'kelime']).neq('id', 'kelime-1').order('sira', { ascending: true });
        if (dn.error) throw dn.error;
        YD.icerik = (Array.isArray(r.data) ? r.data : []).concat(Array.isArray(dn.data) ? dn.data : []); YD.hata = null;
      } catch (e) { YD.hata = e && e.message || 'yuklenemedi'; YD.icerik = []; yukleniyor = null; }
      YD.yuklendi = true;
      return YD.icerik;
    })();
    return yukleniyor;
  };
  YD.bul = function (id) { return YD.icerik.filter(function (x) { return x.id === id; })[0] || null; };
  YD.bolum = function (b) { return YD.icerik.filter(function (x) { return x.bolum === b; }).sort(function (a, c) { return a.sira - c.sira; }); };
  /* 25.12.2026: her zarf kendi içinde 1'den numaralanır (Orta 7, Zor 12). Kimlik (deneme-NN) değişmez, puanlar ona bağlıdır; numara zarftaki sıradır */
  YD.ZARF = { orta: 'Orta', sinav: 'Sınav ayarı', zor: 'Zor' };
  function zorluk(d) { return ((d && (d.meta || (d.veri || {}).meta)) || {}).zorluk || ''; }
  YD.denemeNo = function (d) { var z = zorluk(d), i = YD.bolum('deneme').filter(function (x) { return zorluk(x) === z; }).map(function (x) { return x.id; }).indexOf(d && d.id); return i + 1; };
  YD.denemeAd = function (d) { var n = YD.denemeNo(d), z = YD.ZARF[zorluk(d)]; return z && n ? z + ' ' + n : (d && d.baslik) || ''; };
  /* deneme sorularını gerektiğinde iste (lobi yalnız künyeyi bilir) */
  YD.denemeVeri = async function (id) {
    var d = YD.bul(id); if (!d) return null; if (d.veri) return d.veri;
    var sb = istemci(); if (!sb) return null;
    try { var r = await sb.from('yds_icerik').select('veri').eq('id', id).eq('aktif', true).single(); if (r.error || !r.data) return null; d.veri = r.data.veri; d.meta = d.meta || d.veri.meta; return d.veri; } catch (e) { return null; }
  };
  YD.kelimeVeri = YD.denemeVeri;   /* aynı tembel yükleme: satırın veri'si ilk istekte */
  YD.anahtar = async function (id) {
    if (YD.anahtarlar[id]) return YD.anahtarlar[id];
    var sb = istemci(); if (!sb) return null;
    try { var r = await sb.rpc('yds_anahtar', { p_id: id }); if (r.error || !r.data) return null; YD.anahtarlar[id] = r.data; return r.data; } catch (e) { return null; }
  };

  /* ---------- yardımcılar ---------- */
  YD.el = function (s, k) { return (k || D).querySelector(s); };
  YD.els = function (s, k) { return Array.prototype.slice.call((k || D).querySelectorAll(s)); };
  YD.sakin = function () { return !!A.sakin || (W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); };
  YD.soyle = function (t, ms) { if (A.soyle) A.soyle(t, ms); };
  YD.say = function (el, son, ms, ondalik) {
    if (!el) return; var yaz = function (x) { el.textContent = (ondalik ? x.toFixed(ondalik) : String(Math.round(x))).replace('.', ','); };
    if (YD.sakin()) { yaz(son); return; }
    var t0 = performance.now(), d = ms || 900;
    (function ad(t) { var p = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - p, 3); yaz(son * e); if (p < 1) requestAnimationFrame(ad); })(t0);
  };
  YD.sure = function (sn) { sn = Math.max(0, Math.round(sn)); var s = Math.floor(sn / 3600), d = Math.floor(sn % 3600 / 60), k = sn % 60; return (s ? s + ':' : '') + (d < 10 ? '0' : '') + d + ':' + (k < 10 ? '0' : '') + k; };
  /* kalem çizgisi: SVG yolu çizilerek belirir (CSS .yd-ciz) */
  YD.cizgi = function (d, cls) { return '<svg class="yd-ciz ' + (cls || '') + '" viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true"><path d="' + (d || 'M2 12 C40 4 80 18 120 10 S180 6 198 11') + '" pathLength="1"/></svg>'; };

  /* ---------- yönlendirici ---------- */
  var kok = null, sonRota = '';
  var ACIK = { form: 1, tani: 1 };   /* içerik beklemeden açılan sayfalar */
  function rota() {
    var h = (location.hash || '').replace(/^#\/?/, '') || 'form', p = h.split('/'), ad = p[0];
    if (!YD.sayfa[ad]) { ad = 'form'; p = ['form']; }
    D.body.classList.remove('yd-sinav');
    YD.els('[data-yd-git]').forEach(function (a) { var on = (a.getAttribute('data-yd-esle') || a.getAttribute('data-yd-git')).split(' ').indexOf(ad) >= 0; if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (YD.ayril) { try { YD.ayril(); } catch (e) { /* önceki sayfa temizliği */ } YD.ayril = null; }
    var ayni = sonRota.split('/')[0] === ad; sonRota = h;
    kok.innerHTML = ''; kok.setAttribute('data-rota', ad);
    if (!YD.yuklendi && !ACIK[ad]) { kok.innerHTML = '<div class="yd-yuk"><span class="yd-cark" aria-hidden="true"></span>Kitapçık getiriliyor…</div>'; YD.yukle().then(function () { if (sonRota === h) rotaCiz(ad, p); }); return; }
    rotaCiz(ad, p);
    if (!ayni) W.scrollTo(0, 0);
  }
  function rotaCiz(ad, p) {
    kok.innerHTML = '';
    if (YD.hata && !ACIK[ad]) { kok.innerHTML = '<div class="yd-yuk kagit"><b>İçerik açılamadı.</b> Bağlantını kontrol edip sayfayı yenile. YDS içeriği yalnız paket tanımlı hesaba gelir.</div>'; return; }
    try { YD.sayfa[ad](kok, p.slice(1)); } catch (e) { kok.innerHTML = '<div class="yd-yuk kagit">Bu bölüm açılırken bir sorun oldu. Sayfayı yenilemeyi dene.</div>'; if (W.console) console.error(e); }
    if (A.girisler) A.girisler(kok);
    try { D.dispatchEvent(new CustomEvent('yd:sayfa', { detail: { ad: ad, p: p.slice(1), kok: kok } })); } catch (e) { /* eski tarayıcı */ }
  }
  YD.git = function (h) { if (location.hash === '#' + h) rota(); else location.hash = h; };
  YD.yenile = function () { rota(); };

  function basla() {
    kok = D.getElementById('yd'); if (!kok) return;
    W.addEventListener('hashchange', rota);
    rota();
    YD.yukle().then(function () { if (/^(form)?$/.test((location.hash || '').replace(/^#\/?/, ''))) rota(); });
    senk.indir().then(function (degisti) { if (degisti && !D.body.classList.contains('yd-sinav')) rota(); });
  }
  YD.basla = basla;
  function hazir() { if (D.documentElement.classList.contains('pkapi')) D.addEventListener('acx:paket', basla, { once: true }); else basla(); }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', function () { setTimeout(hazir, 0); }); else setTimeout(hazir, 0);
})();
