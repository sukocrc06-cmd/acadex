/* ==========================================================================
   Acadex · Yönetim paneli · IELTS İÇERİK (js/admin-ielts.js), 14.12.2026
   Çok kullanıcı için içerik havuzu: yapay zekâ taslak üretir, yönetici okur, yayınlar.
   Öğrenci isteğiyle üretim yok; yayınlanmayan taslak öğrenciye görünmez.
   Üretim: supabase/functions/ielts-uret (Groq; çok parçalı Reading 3, Listening 4 çağrı,
   her çağrı bir metin/bölüm; çıktı biçim denetiminden geçer, hata varsa yayınlanamaz,
   o parça yeniden üretilir). Veri: 20261214_ielts_uretim.sql
     ielts_taslak_liste / ielts_taslak_yayinla / ielts_taslak_sil (yalnız yönetici)
     ielts_icerik_yonet / ielts_icerik_aktif (yayındakini gizle/aç)
   Doğal ses: depo 'ielts-ses' (tools/ielts-ses.js ile PC'de üretilip yüklenir); burada yalnız durum.
   ========================================================================== */
(function () {
  'use strict';
  var A = window.AXADM; if (!A) return;
  var X = A.X, $ = A.$, sb = A.sb, toast = A.toast, errMsg = A.errMsg;
  var Z = { taslak: [], yayin: [], ses: {}, calisiyor: false, acik: {}, mesaj: '', pk: { reading: {}, listening: {} }, oneri: {} };

  /* ---------- saf yardımcılar (tests/ielts.js da kullanır) ---------- */
  var BOLUM = {
    reading: { ad: 'Reading (tam deneme)', parca: 3, parcaAd: 'Passage' },
    listening: { ad: 'Listening (tam deneme)', parca: 4, parcaAd: 'Part' },
    task1: { ad: 'Writing Task 1', tur: [['', 'karışık'], ['cizgi', 'çizgi grafik'], ['sutun', 'sütun grafik'], ['pasta', 'pasta grafik'], ['tablo', 'tablo'], ['surec', 'süreç']] },
    task2: { ad: 'Writing Task 2', tur: [['', 'karışık'], ['gorus', 'görüş'], ['tartisma', 'tartışma'], ['avantaj', 'avantaj/dezavantaj'], ['sorun', 'sorun/çözüm'], ['ikili', 'iki soruluk']] },
    speaking: { ad: 'Speaking kartları' }
  };
  /* sunucudaki KAYNAK_ALAN ile aynı (supabase/functions/ielts-uret; test denetler) */
  var KAYNAK_ALAN = ['nasa.gov', 'noaa.gov', 'weather.gov', 'usgs.gov', 'nps.gov', 'nih.gov', 'cdc.gov', 'epa.gov', 'energy.gov', 'fws.gov', 'usda.gov', 'fs.usda.gov'];
  var kaynakSatir = function (t) { return String(t || '').split(/\r?\n/).map(function (x) { return x.trim(); }); };
  /* ---------- konu: taksonomi + uygunluk (22.12.2026) ----------
     Yönetim ekranındaki (js/admin-ielts.js) KONU_ALAN / KONU_YASAK / KONU_UYUM / konuDenetle ile aynı (tests/ielts-konu.js denetler).
     IELTS Academic Reading: genel ilgi alanı, P1 betimleyici → P3 soyut/tartışmalı; Listening: S1 günlük işlem
     diyaloğu, S2 kamusal bilgi monoloğu, S3 akademik ödev tartışması, S4 ders. Üzücü/tartışmalı alanlar kullanılmaz. */
  var KONU_ALAN = {
    reading: {
      1: [['natural history and animal behaviour', 'doğa tarihi, hayvan davranışı'], ['plant science and botany', 'bitki bilimi'], ['history of an invention or technology', 'bir icadın tarihi'], ['archaeology and ancient everyday life', 'arkeoloji, antik gündelik yaşam'], ['geology, landscapes and oceans', 'jeoloji, yer şekilleri, okyanuslar'], ['history of food, crops or trade goods', 'gıda, ürün, ticaret malı tarihi'], ['transport and engineering history', 'ulaşım ve mühendislik tarihi'], ['traditional crafts and materials', 'geleneksel zanaat ve malzemeler']],
      2: [['environmental management and conservation', 'çevre yönetimi, koruma'], ['urban planning and city life', 'kent planlama, şehir yaşamı'], ['public health and nutrition', 'halk sağlığı, beslenme'], ['education and how schools work', 'eğitim, okullar'], ['work, business and the workplace', 'iş dünyası, iş yeri'], ['energy and resources', 'enerji, kaynaklar'], ['agriculture and food production', 'tarım, gıda üretimi'], ['tourism and its effects', 'turizm ve etkileri'], ['design, architecture and buildings', 'tasarım, mimari']],
      3: [['psychology and cognition', 'psikoloji, biliş'], ['language and linguistics', 'dil ve dilbilim'], ['philosophy and history of science', 'bilim felsefesi ve tarihi'], ['behavioural economics and decision making', 'davranışsal iktisat, karar verme'], ['music, art and perception', 'müzik, sanat, algı'], ['anthropology and human societies', 'antropoloji, toplumlar'], ['animal minds and intelligence', 'hayvan zihni, zekâ'], ['memory, learning and creativity', 'bellek, öğrenme, yaratıcılık']]
    },
    listening: {
      1: [['booking accommodation or a holiday', 'konaklama/tatil rezervasyonu'], ['joining a club, gym or library', 'kulüp, spor salonu, kütüphane üyeliği'], ['enrolling on a short course', 'kısa kursa kayıt'], ['reporting lost property', 'kayıp eşya bildirimi'], ['renting a flat or a room', 'ev/oda kiralama'], ['hiring equipment or a vehicle', 'ekipman/araç kiralama'], ['arranging a delivery or a repair', 'teslimat/onarım ayarlama'], ['booking tickets for an event', 'etkinlik bileti']],
      2: [['a guided tour of a museum, garden or historic site', 'müze, bahçe, tarihî yer turu'], ['a local festival or community event', 'yerel festival, topluluk etkinliği'], ['a volunteer programme', 'gönüllü programı'], ['facilities at a new sports or leisure centre', 'yeni spor/eğlence merkezi'], ['changes to local transport or services', 'yerel ulaşım/hizmet değişikliği'], ['a nature reserve or national park visit', 'doğa koruma alanı, milli park'], ['orientation for new staff or students', 'yeni çalışan/öğrenci tanıtımı']],
      3: [['planning a group research project', 'grup araştırma projesi planı'], ['feedback on a draft assignment', 'ödev taslağına geri bildirim'], ['preparing a presentation', 'sunum hazırlığı'], ['analysing survey or field-trip data', 'anket/saha verisi çözümleme'], ['choosing a topic for a dissertation', 'tez konusu seçimi'], ['reviewing a work placement', 'staj değerlendirmesi']],
      4: [['marine biology', 'deniz biyolojisi'], ['ecology and habitat restoration', 'ekoloji, habitat onarımı'], ['history of a technology', 'bir teknolojinin tarihi'], ['materials science', 'malzeme bilimi'], ['child language development', 'çocukta dil gelişimi'], ['architecture and urban history', 'mimarlık ve kent tarihi'], ['economic history of a trade', 'bir ticaretin iktisat tarihi'], ['animal communication', 'hayvan iletişimi']]
    }
  };
  /* engel: sınav yapıcıların kaçındığı alanlar (İngilizce + Türkçe kök) */
  var KONU_YASAK = ['war', 'wars', 'warfare', 'military', 'weapon', 'army', 'terror', 'terrorism', 'religion', 'religious', 'god', 'politics', 'political', 'election', 'death', 'dying', 'funeral', 'suicide', 'murder', 'crime', 'violence', 'abortion', 'sex', 'sexual', 'drug', 'drugs', 'addiction', 'alcohol', 'gambling', 'racism', 'slavery', 'genocide', 'pandemic', 'cancer', 'savaş', 'askeri', 'silah', 'terör', 'din', 'dini', 'siyaset', 'siyasi', 'seçim', 'ölüm', 'intihar', 'cinayet', 'suç', 'şiddet', 'kürtaj', 'cinsel', 'uyuşturucu', 'bağımlılık', 'alkol', 'kumar', 'ırkçılık', 'kölelik', 'soykırım', 'salgın', 'kanser'];
  /* bölüm uyumu: Listening S1/S2 gündelik, S3/S4 akademik */
  var KONU_UYUM = {
    akademik: ['theory', 'research', 'hypothesis', 'evolution', 'cognitive', 'molecular', 'lecture', 'economics', 'linguistics', 'kuram', 'araştırma', 'hipotez', 'evrim', 'ders'],
    gundelik: ['booking', 'reservation', 'membership', 'rent', 'ticket', 'enquiry', 'delivery', 'rezervasyon', 'üyelik', 'kira', 'bilet', 'teslimat']
  };
  var konuKelime = function (t) { return String(t || '').toLocaleLowerCase('tr').split(/[^a-zçğıöşü0-9]+/).filter(Boolean); };
  /* {engel: [...], uyari: [...]} — engel varsa üretilmez; uyarı yalnız bilgi */
  var konuDenetle = function (konu, bolum, n, mevcut) {
    var k = String(konu || '').trim(), out = { engel: [], uyari: [] }; if (!k) return out;
    var w = konuKelime(k);
    var yasak = w.filter(function (x) { return KONU_YASAK.indexOf(x) >= 0 || KONU_YASAK.indexOf(x.replace(/s$/, '')) >= 0; });
    if (yasak.length) out.engel.push('IELTS üzücü/tartışmalı alanlardan kaçınır: "' + yasak.join(', ') + '"');
    if (w.length > 14) out.uyari.push('konu çok uzun: bir başlık ve bir açı yeter');
    if (w.length === 1 && w[0].length < 5) out.uyari.push('konu çok genel: bir açı ekle (ör. "bees: how colonies choose a new home")');
    var tk = k.split(/\s+/), buyuk = function (x) { return /^[A-ZÇĞİÖŞÜ][a-zçğıöşü]/.test(x); };
    if (tk.some(function (x, i) { return i < tk.length - 1 && buyuk(x) && buyuk(tk[i + 1]); }) && !tk.every(function (x) { return x.length <= 3 || buyuk(x); })) out.uyari.push('gerçek kişi/marka adı olabilir: yaşayan kişi ve marka kullanılmaz (tarihî kişi olabilir)');
    if (bolum === 'listening' && (n === 1 || n === 2) && w.some(function (x) { return KONU_UYUM.akademik.indexOf(x) >= 0; })) out.uyari.push('Part ' + n + ' gündelik bir bağlamdır; bu konu ders gibi duruyor (Part 3–4\'e daha uygun)');
    if (bolum === 'listening' && (n === 3 || n === 4) && w.some(function (x) { return KONU_UYUM.gundelik.indexOf(x) >= 0; })) out.uyari.push('Part ' + n + ' akademik bir bağlamdır; bu konu gündelik işlem gibi duruyor (Part 1\'e daha uygun)');
    var oz = function (t) { return konuKelime(t).filter(function (x) { return x.length >= 4; }); }, a = oz(k);
    (mevcut || []).some(function (b) {
      var bb = oz(b), ortak = a.filter(function (x) { return bb.indexOf(x) >= 0; }).length;
      if (ortak >= 2 && ortak / Math.max(1, Math.min(a.length, bb.length)) >= 0.6) { out.uyari.push('yayındaki/taslaktaki bir konuya çok benziyor: "' + b + '"'); return true; }
      return false;
    });
    return out;
  };
  var DURUM = { uretiliyor: ['sürüyor', 'mavi'], hazir: ['yayına hazır', 'yesil'], hatali: ['denetimden geçmedi', 'kirmizi'] };
  /* çok parçalı taslakta eksik ya da hatalı parça numaraları */
  var eksikParcalar = function (t) {
    var b = BOLUM[t.bolum]; if (!b || !b.parca) return [];
    var var_ = ((t.veri && t.veri.metinler) || []).map(function (m) { return m.no; }), out = [];
    for (var n = 1; n <= b.parca; n++) {
      var et = b.parcaAd + ' ' + n + ':';
      if (var_.indexOf(n) < 0 || (t.hatalar || []).some(function (h) { return String(h).indexOf(et) === 0; })) out.push(n);
    }
    return out;
  };
  /* 22.12.2026: parça model yüzünden düştüyse (kota, kesilen yanıt, zaman aşımı) ekran 60 sn bekleyip bir kez kendisi yeniden dener.
     İçerik hatası (kanıt yok, soru sayısı…) bekleyerek düzelmez: o zaman yeniden denenmez. */
  var MODEL_HATA = /model cevap vermedi|süre doldu|zaman aşımı|HTTP (429|5\d\d)|yanıt kesildi|546|504|timeout|WORKER_LIMIT|Failed to send|FunctionsFetchError/i;
  var YENIDEN_SN = 60;
  var parcaModelHatasi = function (t, bolum, n) {
    var et = BOLUM[bolum].parcaAd + ' ' + n + ':';
    return !!t && (t.hatalar || []).some(function (h) { return String(h).indexOf(et) === 0 && MODEL_HATA.test(h); });
  };
  var hataAd = function (e) {
    var m = errMsg(e);
    if (/ielts_taslak|ielts_icerik_yonet|does not exist|PGRST20|42P01|42883/i.test(m)) return 'Önce Supabase SQL Editor\'de 20261214_ielts_uretim.sql çalıştırılmalı.';
    if (/Failed to send|FunctionsFetchError|404/i.test(m)) return 'ielts-uret fonksiyonu yayında değil (Supabase panelinden deploy; adres …/functions/v1/ielts-uret olmalı).';
    if (/546|504|timeout|WORKER_LIMIT|non-2xx/i.test(m)) return 'Üretim zaman sınırına takıldı: taslaktaki "… üret" düğmesiyle o parçayı yeniden üret.';
    return m;
  };

  /* ---------- veri ---------- */
  var yukle = async function () {
    var a = await sb.rpc('ielts_taslak_liste'); if (a.error) throw a.error;
    var b = await sb.rpc('ielts_icerik_yonet'); if (b.error) throw b.error;
    Z.taslak = a.data || []; Z.yayin = b.data || [];
  };
  var sesDurum = async function () {
    var l = Z.yayin.filter(function (r) { return r.bolum === 'listening'; });
    await Promise.all(l.map(async function (r) {
      try { var x = await sb.storage.from('ielts-ses').list(r.id, { limit: 1000 }); Z.ses[r.id] = x.error ? null : (x.data || []).filter(function (f) { return /\.mp3$/.test(f.name); }).length; }
      catch (e) { Z.ses[r.id] = null; }
    }));
  };
  var bekle = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
  var cagirHam = async function (govde) {
    var r = await sb.functions.invoke('ielts-uret', { body: govde });
    if (r.error) {
      var ic = null; try { ic = r.error.context && (await r.error.context.json()); } catch (e) { /* yok */ }
      throw new Error((ic && ic.error) || r.error.message);
    }
    return r.data || {};
  };
  var cagir = async function (govde) { var d = await cagirHam(govde); return d && d.taslak; };
  /* benzerlik denetimi için yayındaki ve taslaktaki konular/başlıklar */
  var mevcutKonular = function () {
    var L = [];
    Z.yayin.forEach(function (r) { if (r.baslik) L.push(String(r.baslik).replace(/^(Academic Reading|Listening) · /, '')); });
    Z.taslak.forEach(function (t) { if (t.konu) L.push(t.konu); Object.keys((t.veri && t.veri.konular) || {}).forEach(function (n) { if (t.veri.konular[n]) L.push(t.veri.konular[n]); }); });
    return L;
  };
  var uyHtml = function (d) {
    return d.engel.map(function (x) { return '<span class="ai-uy-e">⛔ ' + X(x) + '</span>'; }).join('') + d.uyari.map(function (x) { return '<span class="ai-uy-u">⚠ ' + X(x) + '</span>'; }).join('');
  };

  /* ---------- önizleme ---------- */
  /* taslak denetimden geçmemiş olabilir: cevap dizi, metin, nesne ya da boş gelebilir; önizleme hiçbirinde çökmez */
  var cevapYaz = function (c) {
    if (c == null) return '—';
    if (Array.isArray(c)) return c.map(metinYaz).join(' / ');
    if (typeof c === 'object') return Array.isArray(c.set) ? c.set.join(', ') : metinYaz(c);
    return String(c);
  };
  var metinYaz = function (x) { return x == null ? '' : typeof x === 'object' ? (x.s || x.metin || JSON.stringify(x)) : String(x); };
  var onizle = function (t) {
    var v = t.veri || {}, an = t.anahtar || {};
    if (t.bolum === 'reading' || t.bolum === 'listening') {
      return (v.metinler || []).map(function (m) {
        var govde = m.paragraflar ? m.paragraflar.map(function (p, i) { return '<p>' + (m.harfli ? '<b>' + String.fromCharCode(65 + i) + '</b> ' : '') + X(p) + '</p>'; }).join('')
          : (m.senaryo || []).map(function (z) { return z.bekle ? '<p class="sub">⏸ ' + z.bekle + ' sn · ' + X(z.n || '') + '</p>' : '<p><b>' + X(((v.roller || {})[z.k] || {}).ad || z.k) + ':</b> ' + X(z.t) + '</p>'; }).join('');
        var sorular = (m.gruplar || []).map(function (g) {
          var nolar = (g.nolar || []).slice(); if (!nolar.length && g.ilk > 0 && g.son >= g.ilk && g.son - g.ilk < 60) for (var i = g.ilk; i <= g.son; i++) nolar.push(i);
          return '<li><b>' + X(g.tip) + '</b> ' + X(nolar.length ? nolar[0] + '–' + nolar[nolar.length - 1] : '?') + ' · ' + X(g.yonerge || g.soru || '') +
            '<ul>' + nolar.map(function (n) {
              var mad = (g.maddeler || []).find(function (x) { return x.no === n; }), c = (an.cevap || {})[n];
              return '<li>' + n + '. ' + X(mad ? (mad.m || mad.soru || '') : '') + ' → <b>' + X(cevapYaz(c)) + '</b> <span class="sub">' + X(metinYaz((an.aciklama || {})[n])) + '</span></li>';
            }).join('') + '</ul></li>';
        }).join('');
        var kay = m.kaynak ? '<p class="sub">Bilgi kaynağı (kamu malı): <a href="' + X(m.kaynak.url) + '" target="_blank" rel="noopener noreferrer">' + X(m.kaynak.baslik || m.kaynak.url) + '</a></p>' : '';
        return '<details class="ai-m"><summary>' + X(BOLUM[t.bolum].parcaAd + ' ' + m.no + ' · ' + m.baslik) + (m.kaynak ? ' · kaynaklı' : '') + '</summary>' + kay + '<div class="ai-metin">' + govde + '</div><ol class="ai-soru">' + sorular + '</ol></details>';
      }).join('') || '<p class="sub">Henüz parça yok.</p>';
    }
    if (t.bolum === 'task1' || t.bolum === 'task2') {
      return '<p><b>' + X(v.soru || '') + '</b></p>' + (v.model || []).map(function (p) { return '<p>' + X(p.map(function (c) { return c.c; }).join(' ')) + '</p>'; }).join('');
    }
    return (v.part2 || []).map(function (c) { return '<p><b>' + X(c.baslik) + '</b> · ' + X(c.madde.join(' / ')) + '</p>'; }).join('') + (v.part1 || []).map(function (p) { return '<p class="sub">' + X(p.konu) + ': ' + X(p.sorular.join(' ')) + '</p>'; }).join('');
  };

  var taslakHtml = function (t) {
    var d = DURUM[t.durum] || [t.durum, ''], eksik = eksikParcalar(t), b = BOLUM[t.bolum] || { ad: t.bolum };
    return '<div class="ai-t" data-t="' + X(t.id) + '"><div class="ai-ust"><span class="ai-d ' + d[1] + '">' + X(d[0]) + '</span><b>' + X(t.baslik) + '</b><span class="sub">' + X(b.ad) + (t.konu ? ' · konu: ' + X(t.konu) : '') + ' · ' + X(t.model || '—') + ' · ' + X(A.AGO ? A.AGO(t.created_at) : t.created_at) + '</span></div>' +
      ((t.hatalar || []).length ? '<ul class="ai-hata">' + t.hatalar.slice(0, 12).map(function (h) { return '<li>' + X(h) + '</li>'; }).join('') + ((t.hatalar.length > 12) ? '<li>… +' + (t.hatalar.length - 12) + '</li>' : '') + '</ul>' : '') +
      '<div class="tools">' +
        '<button type="button" class="btn ghost sm" data-ai-on="' + X(t.id) + '">' + (Z.acik[t.id] ? 'önizlemeyi kapat' : 'önizle') + '</button>' +
        (t.durum === 'hazir' ? '<button type="button" class="btn blue sm" data-ai-yayin="' + X(t.id) + '">yayınla</button>' : '') +
        eksik.map(function (n) { return '<button type="button" class="btn sm" data-ai-parca="' + X(t.id) + '" data-n="' + n + '">' + X(b.parcaAd + ' ' + n) + ' üret</button>'; }).join('') +
        '<button type="button" class="btn ghost sm" data-ai-sil="' + X(t.id) + '">sil</button>' +
      '</div>' + (Z.acik[t.id] ? '<div class="ai-on">' + onizle(t) + '</div>' : '') + '</div>';
  };

  /* tıklamalar kapsayıcıya BİR KEZ bağlanır (ciz her çağrıda innerHTML'i yeniler) */
  var bagla = function (m) {
    var prog = function (t) { Z.mesaj = t; var p = $('#ai-prog', m); if (p) p.textContent = t; };

    var parcaUret = async function (bolum, nolar, id, konu, kaynaklar, pk) {
      var b = BOLUM[bolum], t = null;
      for (var i = 0; i < nolar.length; i++) {
        prog(b.parcaAd + ' ' + nolar[i] + ' yazılıyor… (' + (i + 1) + '/' + nolar.length + ')');
        var g = { islem: 'parca', bolum: bolum, parca: nolar[i], taslak_id: id || (t && t.id) || null, konu: konu }; if (kaynaklar && kaynaklar[nolar[i] - 1]) g.kaynak = kaynaklar[nolar[i] - 1];
        if (pk && pk[nolar[i]]) g.parcaKonu = pk[nolar[i]];
        /* bir parça ağ/zaman sınırına takılırsa öteki parçalar yine üretilir; eksik parça taslakta "… üret" düğmesiyle tamamlanır */
        for (var dene = 0; dene < 2; dene++) {
          var dusme = null;
          try { t = await cagir(g); id = t.id; g.taslak_id = id; if (parcaModelHatasi(t, bolum, nolar[i])) dusme = 'model'; }
          catch (er) {
            if (!id) {   /* taslak ilk çağrıda oluşur: kimliği bilmiyorsak sunucudaki son taslağı al */
              await yukle().catch(function () {});
              var son = Z.taslak.find(function (x) { return x.bolum === bolum && x.durum === 'uretiliyor'; });
              if (!son) throw er;
              id = son.id; t = son; g.taslak_id = id;
            }
            dusme = MODEL_HATA.test(errMsg(er)) ? 'model' : null;
            if (!dusme || dene) toast(b.parcaAd + ' ' + nolar[i] + ': ' + hataAd(er), true);
          }
          if (dusme !== 'model' || dene) break;
          /* model yoğun: dakikalık kota dolsun diye bekle, sonra aynı parçayı bir kez daha iste */
          for (var sn = YENIDEN_SN; sn > 0; sn--) { prog(b.parcaAd + ' ' + nolar[i] + ': model yoğun, ' + sn + ' sn sonra kendiliğinden yeniden denenecek…'); await bekle(1000); }
          prog(b.parcaAd + ' ' + nolar[i] + ' yeniden yazılıyor… (' + (i + 1) + '/' + nolar.length + ')');
        }
      }
      return t;
    };
    var bitir = async function (t) {
      Z.calisiyor = false;
      prog(t ? (t.durum === 'hazir' ? 'Taslak hazır: önizle, beğenirsen yayınla.' : t.durum === 'hatali' ? 'Taslak denetimden geçmedi: hatalı parçayı yeniden üret ya da sil.' : 'Taslak kaydedildi.') : '');
      await yukle(); ciz(m); if (t) { Z.acik[t.id] = true; ciz(m); }
    };

    m.addEventListener('click', async function (e) {
      var b;
      if ((b = e.target.closest('[data-ai-on]'))) { var id = b.getAttribute('data-ai-on'); Z.acik[id] = !Z.acik[id]; ciz(m); return; }
      if ((b = e.target.closest('[data-ai-parca]'))) {
        if (Z.calisiyor) return; Z.calisiyor = true; b.disabled = true;
        var tid = b.getAttribute('data-ai-parca'), t = Z.taslak.find(function (x) { return x.id === tid; });
        try { await bitir(await parcaUret(t.bolum, [+b.getAttribute('data-n')], tid, t.konu)); }
        catch (er) { toast(hataAd(er), true); prog(''); Z.calisiyor = false; b.disabled = false; }
        return;
      }
      if ((b = e.target.closest('[data-ai-yayin]'))) {
        if (!A.confirmBox('Bu taslak yayınlansın mı? IELTS paketi olan bütün öğrenciler görür.')) return;
        try { var r = await sb.rpc('ielts_taslak_yayinla', { p_id: b.getAttribute('data-ai-yayin') }); if (r.error) throw r.error; toast('Yayınlandı: ' + r.data); await yukle(); await sesDurum(); ciz(m); }
        catch (er) { toast(hataAd(er), true); }
        return;
      }
      if ((b = e.target.closest('[data-ai-sil]'))) {
        if (!A.confirmBox('Taslak silinsin mi?')) return;
        try { var r2 = await sb.rpc('ielts_taslak_sil', { p_id: b.getAttribute('data-ai-sil') }); if (r2.error) throw r2.error; await yukle(); ciz(m); }
        catch (er) { toast(hataAd(er), true); }
        return;
      }
      if ((b = e.target.closest('[data-ai-hepsi]'))) {
        var hazir = Z.taslak.filter(function (t) { return t.durum === 'hazir'; });
        if (!hazir.length || !A.confirmBox(hazir.length + ' hazır taslak yayınlansın mı? IELTS paketi olan bütün öğrenciler görür.')) return;
        var ok = 0; b.disabled = true;
        for (var hi = 0; hi < hazir.length; hi++) { var r8 = await sb.rpc('ielts_taslak_yayinla', { p_id: hazir[hi].id }); if (!r8.error) ok++; }
        toast(ok + '/' + hazir.length + ' taslak yayınlandı.', ok < hazir.length); await yukle(); await sesDurum(); ciz(m);
        return;
      }
      if ((b = e.target.closest('[data-ai-aktif]'))) {
        try { var r3 = await sb.rpc('ielts_icerik_aktif', { p_id: b.getAttribute('data-ai-aktif'), p_aktif: b.getAttribute('data-v') === '1' }); if (r3.error) throw r3.error; await yukle(); ciz(m); }
        catch (er) { toast(hataAd(er), true); }
      }
    });
    return { parcaUret: parcaUret, bitir: bitir, prog: prog };
  };
  var IS = null;

  var ciz = function (m) {
    var say = {}; Z.yayin.forEach(function (r) { if (r.aktif) say[r.bolum] = (say[r.bolum] || 0) + 1; });
    m.innerHTML =
      '<style>.ai-t{border:1px solid var(--line,#e5e5e5);border-radius:12px;padding:12px;margin:10px 0}.ai-ust{display:flex;flex-wrap:wrap;gap:8px;align-items:baseline}.ai-d{font-size:12px;padding:2px 8px;border-radius:99px;background:#eef}.ai-d.yesil{background:#e3f6e8;color:#126b34}.ai-d.kirmizi{background:#fde7e7;color:#a12020}.ai-hata{margin:8px 0;color:#a12020;font-size:13px}.ai-on{margin-top:10px;max-height:520px;overflow:auto;font-size:14px;line-height:1.5}.ai-m summary{cursor:pointer;font-weight:600;margin:6px 0}.ai-metin{background:#fafafa;padding:8px 12px;border-radius:8px}.ai-soru li{margin:4px 0}.ai-prog{font-size:14px;margin-top:8px}.ai-pk{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px 12px;flex-basis:100%}.ai-pk .fld{margin:0}.ai-uy{display:flex;flex-direction:column;gap:2px;font-size:12px;min-height:0}.ai-uy-e{color:#e5484d}.ai-uy-u{color:#d39e1a}.ai-oneri{flex-basis:100%;display:grid;gap:10px}.ai-on-p h4{margin:4px 0;font-size:13px;opacity:.8}.ai-on-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px}.ai-on-c{text-align:left;padding:10px 12px;border:1px solid var(--line,#ddd);border-radius:10px;background:transparent;color:inherit;cursor:pointer;font:inherit;display:flex;flex-direction:column;gap:3px}.ai-on-c:hover,.ai-on-c.sec{border-color:#6e7bff;box-shadow:0 0 0 1px #6e7bff inset}.ai-on-c b{font-size:14px}.ai-on-c small{opacity:.75;font-size:12px}.ai-on-c em{font-style:normal;font-size:11px;opacity:.6}</style>' +
      '<div class="kpis">' + ['reading', 'listening', 'task1', 'task2', 'speaking'].map(function (k) { return '<div class="kpi"><div class="k" lang="en">' + X(BOLUM[k].ad.split(' (')[0]) + '</div><div class="v">' + (say[k] || 0) + '</div><div class="s">yayında</div></div>'; }).join('') + '</div>' +
      '<div class="card"><h2>Yeni içerik üret</h2><p class="sub">Yapay zekâ özgün bir taslak yazar (kitaplardan metin alınmaz, veriler kurgusal). Taslak denetimden geçerse "yayına hazır" olur; sen okuyup yayınlayınca IELTS paketi olan herkese açılır. Tam Reading 3, Listening 4 ayrı çağrıdır (her biri ~20–60 sn).</p>' +
        '<form id="ai-form" class="tools" novalidate><label class="fld">Bölüm<select class="in" id="ai-b">' + Object.keys(BOLUM).map(function (k) { return '<option value="' + k + '">' + X(BOLUM[k].ad) + '</option>'; }).join('') + '</select></label>' +
        '<label class="fld" id="ai-tur-k" hidden>Tür<select class="in" id="ai-tur"></select></label>' +
        '<label class="fld grow">Konu (isteğe bağlı)<input class="in" id="ai-konu" maxlength="160" placeholder="ör. urban farming, sleep research"><small class="ai-uy" data-ai-uy="0"></small></label>' +
        '<button type="button" class="btn sm" id="ai-oner" data-ai-oner style="align-self:center">✨ Konu öner</button>' +
        '<div class="ai-pk" id="ai-pk-k"></div><div class="ai-oneri" id="ai-oneri" aria-live="polite"></div>' +
        '<label class="fld grow" id="ai-kay-k" style="flex-basis:100%">Kaynak adresleri (isteğe bağlı, her satır bir parça)<textarea class="in" id="ai-kay" rows="3" spellcheck="false" placeholder="https://science.nasa.gov/…  (1. satır Passage/Part 1, 2. satır 2 …; boş satır = serbest konu)"></textarea><small class="sub">Yalnız kamu malı ABD kurum siteleri: ' + X(KAYNAK_ALAN.join(', ')) + '. Metin sayfadaki bilgilerden kendi cümleleriyle yazılır; 8 kelimelik birebir parça varsa taslak denetimden geçmez.</small></label>' +
        '<button type="submit" class="btn blue" id="ai-uret">Üret</button></form><div class="ai-prog" id="ai-prog" aria-live="polite">' + X(Z.mesaj || '') + '</div></div>' +
      '<div class="card"><div class="ai-ust" style="justify-content:space-between"><h2 style="margin:0">Taslaklar</h2>' + (Z.taslak.some(function (t) { return t.durum === 'hazir'; }) ? '<button type="button" class="btn blue sm" data-ai-hepsi>hazır olanların hepsini yayınla (' + Z.taslak.filter(function (t) { return t.durum === 'hazir'; }).length + ')</button>' : '') + '</div>' + (Z.taslak.length ? Z.taslak.map(taslakHtml).join('') : '<p class="sub">Taslak yok.</p>') + '</div>' +
      '<div class="card"><h2>Yayındaki içerik</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Bölüm</th><th>Başlık</th><th>Kimlik</th><th>Doğal ses</th><th>Durum</th></tr></thead><tbody>' +
        Z.yayin.map(function (r) {
          var s = r.bolum !== 'listening' ? '—' : Z.ses[r.id] == null ? '…' : Z.ses[r.id] ? '✓ ' + Z.ses[r.id] + ' dosya' : 'yok (tarayıcı sesi)';
          return '<tr><td>' + X(r.bolum) + '</td><td>' + X(r.baslik) + '</td><td class="mono">' + X(r.id) + '</td><td>' + X(s) + '</td><td><button type="button" class="btn ' + (r.aktif ? 'ghost' : '') + ' sm" data-ai-aktif="' + X(r.id) + '" data-v="' + (r.aktif ? '0' : '1') + '">' + (r.aktif ? 'yayında · gizle' : 'gizli · aç') + '</button></td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="sub">Doğal ses (Kokoro) PC\'de üretilir: <code>node tools/ielts-ses.js uret --db</code> sonra <code>node tools/ielts-ses.js yukle</code>. Ses yoksa öğrenci tarayıcı sesini duyar.</p></div>';

    /* parça konuları + öneri kartları + canlı uygunluk */
    var pkCiz = function () {
      var bolum = $('#ai-b', m).value, b = BOLUM[bolum], kk = $('#ai-pk-k', m), ok = $('#ai-oneri', m);
      $('#ai-oner', m).style.display = b.parca ? '' : 'none';   /* .btn display kuralı hidden'ı ezebilir */
      if (!b.parca) { kk.innerHTML = ''; ok.innerHTML = ''; return; }
      var pk = Z.pk[bolum];
      kk.innerHTML = Array.from({ length: b.parca }, function (_, i) {
        var n = i + 1;
        return '<label class="fld">' + X(b.parcaAd + ' ' + n) + ' konusu<input class="in" data-ai-pk="' + n + '" maxlength="160" value="' + X(pk[n] || '') + '" placeholder="boş = ortak konu ya da serbest"><small class="ai-uy" data-ai-uy="' + n + '"></small></label>';
      }).join('');
      var o = Z.oneri[bolum];
      ok.innerHTML = !o ? '' : o.yukleniyor ? '<p class="sub">Konular düşünülüyor… (~10–20 sn)</p>' : o.map(function (p) {
        return '<div class="ai-on-p"><h4>' + X(b.parcaAd + ' ' + p.n) + '</h4><div class="ai-on-k">' + (p.secenekler.length ? p.secenekler.map(function (c, j) {
          return '<button type="button" class="ai-on-c' + (pk[p.n] === c.konu ? ' sec' : '') + '" data-ai-sec="' + p.n + ':' + j + '"><b lang="en">' + X(c.baslik) + '</b><small lang="en">' + X(c.aci) + '</small><small>' + X(c.tr) + '</small>' + (c.alan ? '<em>' + X(c.alan) + '</em>' : '') + (c.uyari.length ? '<span class="ai-uy">' + c.uyari.map(function (x) { return '<span class="ai-uy-u">⚠ ' + X(x) + '</span>'; }).join('') + '</span>' : '') + '</button>';
        }).join('') : '<p class="sub">Uygun öneri gelmedi; yeniden dene.</p>') + '</div></div>';
      }).join('');
      uyGuncel();
    };
    var uyGuncel = function () {
      var bolum = $('#ai-b', m).value, mv = mevcutKonular();
      var g = $('[data-ai-uy="0"]', m); if (g) g.innerHTML = uyHtml(konuDenetle($('#ai-konu', m).value, bolum, BOLUM[bolum].parca ? 0 : null, mv));
      Array.prototype.forEach.call(m.querySelectorAll('[data-ai-pk]'), function (inp) { var n = +inp.getAttribute('data-ai-pk'), u = $('[data-ai-uy="' + n + '"]', m); if (u) u.innerHTML = uyHtml(konuDenetle(inp.value, bolum, n, mv)); });
    };
    m.querySelector('#ai-form').addEventListener('input', function (e) {
      var inp = e.target.closest('[data-ai-pk]'); if (inp) Z.pk[$('#ai-b', m).value][+inp.getAttribute('data-ai-pk')] = inp.value.trim();
      if (inp || e.target.id === 'ai-konu') uyGuncel();
    });
    m.querySelector('#ai-form').addEventListener('click', async function (e) {
      var c = e.target.closest('[data-ai-sec]');
      if (c) { var q = c.getAttribute('data-ai-sec').split(':'), bolum = $('#ai-b', m).value, o = Z.oneri[bolum], p = o && o.find(function (x) { return x.n === +q[0]; }); if (p) { Z.pk[bolum][p.n] = p.secenekler[+q[1]].konu; pkCiz(); } return; }
      if (e.target.closest('[data-ai-oner]')) {
        var bl = $('#ai-b', m).value, btn = e.target.closest('[data-ai-oner]'); if (!BOLUM[bl].parca || btn.disabled) return;
        btn.disabled = true; Z.oneri[bl] = { yukleniyor: true }; pkCiz();
        try { var d = await cagirHam({ islem: 'konu', bolum: bl }); Z.oneri[bl] = Array.isArray(d.konu) ? d.konu : []; }
        catch (er) { Z.oneri[bl] = null; toast(hataAd(er), true); }
        btn.disabled = false; pkCiz();
      }
    });
    var turGuncel = function () {
      var b = BOLUM[$('#ai-b', m).value], k = $('#ai-tur-k', m);
      $('#ai-kay-k', m).hidden = !b.parca; pkCiz();
      k.hidden = !b.tur; if (b.tur) $('#ai-tur', m).innerHTML = b.tur.map(function (x) { return '<option value="' + x[0] + '">' + X(x[1]) + '</option>'; }).join('');
    };
    $('#ai-b', m).addEventListener('change', turGuncel); turGuncel();
    $('#ai-form', m).addEventListener('submit', async function (e) {
      e.preventDefault(); if (Z.calisiyor) return;
      var bolum = $('#ai-b', m).value, konu = $('#ai-konu', m).value.trim(), tur = $('#ai-tur', m).value, btn = $('#ai-uret', m), kay = kaynakSatir($('#ai-kay', m).value);
      var pk = BOLUM[bolum].parca ? Z.pk[bolum] : {};
      if (BOLUM[bolum].parca) {
        var engel = [konu].concat(Object.keys(pk).map(function (n) { return pk[n]; })).map(function (k2) { return konuDenetle(k2, bolum, 0, []).engel; }).filter(function (x) { return x.length; });
        if (engel.length) { toast('Konu uygun değil: ' + engel[0][0], true); uyGuncel(); return; }
      }
      Z.calisiyor = true; btn.disabled = true;
      try {
        var t = BOLUM[bolum].parca ? await IS.parcaUret(bolum, Array.from({ length: BOLUM[bolum].parca }, function (_, i) { return i + 1; }), null, konu, kay, pk)
          : (IS.prog('Yazılıyor…'), await cagir({ islem: 'tek', bolum: bolum, tur: tur, konu: konu }));
        if (pk && BOLUM[bolum].parca) { Z.pk[bolum] = {}; Z.oneri[bolum] = null; }   /* kullanılan konular bir sonraki üretime taşınmasın */
        await IS.bitir(t);
      } catch (er) { toast(hataAd(er), true); IS.prog(''); Z.calisiyor = false; btn.disabled = false; await yukle().catch(function () {}); }
    });
  };

  A.VIEWS.ielts = async function (m) {
    try { await yukle(); }
    catch (e) {
      m.innerHTML = '<div class="card"><h2>IELTS içerik üretimi henüz kurulmadı</h2><p class="sub">' + X(hataAd(e)) + '</p></div>';
      return;
    }
    /* #adm-main bütün görünümlerde ortak: dinleyici kendi kabımıza bağlanır, başka sayfaya taşmaz */
    m.innerHTML = '<div data-ai-kok></div>'; var k = m.firstChild;
    IS = bagla(k); ciz(k);
    sesDurum().then(function () { if (k.isConnected && !Z.calisiyor) ciz(k); });
  };
  window.AXIELTS_ADMIN_TEST = { parcaModelHatasi: parcaModelHatasi, MODEL_HATA: MODEL_HATA, ayar: function (o) { if (o.YENIDEN_SN != null) YENIDEN_SN = o.YENIDEN_SN; }, KONU_ALAN: KONU_ALAN, KONU_YASAK: KONU_YASAK, KONU_UYUM: KONU_UYUM, konuDenetle: konuDenetle, eksikParcalar: eksikParcalar, BOLUM: BOLUM, hataAd: hataAd, onizle: onizle, KAYNAK_ALAN: KAYNAK_ALAN, kaynakSatir: kaynakSatir };
})();
