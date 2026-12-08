/* ==========================================================================
   ACADEX — #93 KALAN K2: OLGU DIŞI SINIFLAYICI (istemci = sunucu) · YAZIYLA SAYI (tests/sunum-93-olgu.js)

   NEDEN VAR (07.12.2026): #93 bağımsız denetiminin kalan maddeleri. Her düzeltme yerinde "#93 kalan" işareti taşır. Her madde için
   (1) sondanın ÖZGÜN girdisi düzeltilmiş davranışı verir, (2) karşı örnek (doğru davranış korunur), (3) düzeltme metni bellekteki kopyada
   geri alınınca aynı girdiler eski hatayı yeniden üretir (mutasyon).
     R1-04  uyOlguDegil/uyTur (istemci js/acadex-ink.js = sunucu sunum-research/index.ts): çerçeve ya da soru kılığındaki iddia "olgu değil"
            sayılıyordu: (a) UY_NA_TUMCE yalnız "that" ve TR -dığı/-acağı tümlecini tanıyordu, EN how/why/whether/what/which yan cümlesini
            ("Next, we will look at how the new drug cut mortality …") tanımıyordu; (b) soru kapısı her tek cümlelik soruyu olgu dışı sayıyordu,
            iddia taşıyan söz sorusu ("Did you know (that) X?", "Isn't it true that X?", "… yol açtığını biliyor muydunuz?", "Biliyor muydunuz, X?")
            ve ", no?"/", eh?" kuyruk sorusu dahil; (c) UY_NA_DEGER'in \p{L}+m[ae]l[ıi] seçeneği "temeli/ihtimali/anomali" adını gereklilik kipi
            sanıyordu ("Bence otizmin temeli aşılardır." görüş + değerlendirme diye olgu dışı). Sonuç: anlam denetimi uyarısı (uyTur 'yok')
            istemcide de sunucuda da yazılmıyordu, #50 idKarar 'not_applicable' dönüyordu. #50 tarafı K1 (R1-05) ile zaten uyOlguDegil'e
            bağlı: idOlguDegil = ID_NA ∪ uyOlguDegil; ayrı veto (analist tasarımındaki uyIddiaIzi) gerekmedi.
     R1-07  onDenetle (K7 sayı çıkarma yolu): çıkarılan doğrulanmamış sayı çekimli Türkçe sayıyla ("ikiye/dörde katlanan", "üçte biri",
            "onda biri", "bini aşkın"), sıra sözcüğüyle ("dördüncü", "tenth"), eksik EN 14/16–19 ya da kat/kesir sözcüğüyle ("quadrupled",
            "fourfold", "a third") geri gelebiliyordu: ON_SAYI_SOZ sözcük sınırı çekim ekini görmüyordu. Yeni ON_SAYI_SOZ_EK (ünlü uyumlu ekler;
            "bina", "onu", "bu yüzden", "altını", "biner", "ikincil", "beşeri" sayı değil), anahtar sayının kökü; "yüz yüze" deyimi sayılmaz.
     R2-7   aynı kural iki dilin sözcüklerini birden sayıyordu: Türkçe destede "seven" (sevmek), İngilizce destede "bin" (kutu) yeni sayı
            sanılıp meşru öneri 'sayi' diye reddediliyordu. ON_SOZ_ES eşseslileri deste diline göre (onDil) dışarıda tutar.
     K2-4   sunucu onDogrula/sdDogrula sayıyı yalnız rakamla denetler; yazıyla sayı kuralının sunucu kopyası YOK ve eklenmedi (karar):
            öneri istemciye uygulanmadan önce onDenetle'den geçer (onModel, onUygula uygulama anında yeniden, imModel); sunucu hiçbir zaman
            değişiklik uygulamaz. İkinci kopya eşzamanlama yükü + elle deploy getirir, güvenlik kazancı getirmez. UY aynası (R1-04) ise sunucuya
            UYGULANDI: sunucunun uyOlguDegil/uyTur'u anlam denetimi uyarısını kendisi yazar.
   Senaryo kimlikleri: OL-<madde><harf>; "-M" mutasyon, "-K" istemci = sunucu aynası.

   NE SINAMAZ: saf Node dilimleri (ağ, model, Chrome YOK; değişiklik ekranda yeni öğe çizmez). Girdiler sentetik cümlelerdir; sınıflayıcının ve
   istemci denetiminin davranışını kanıtlar, canlı üretim başarısını KANITLAMAZ. Sunucu değişikliği (sunum-research) elle deploy ister.
   Çalıştırma:  node tests/sunum-93-olgu.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const ts = require('typescript');
const { makeRunner, readSource, sliceDeclaration, loadFromSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const ink = readSource('js/acadex-ink.js').replace(/\r\n/g, '\n');
const SRV_PATH = 'supabase/functions/sunum-research/index.ts';
const SRV_K = readSource(SRV_PATH).replace(/\r\n/g, '\n');
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'dilim yok: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'dilim sonu yok: ' + b.slice(0, 60)); return src.slice(i, j); };
const satir = (src, bas) => { const m = src.match(new RegExp(bas.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^\\n]+')); assert.ok(m, 'satır yok: ' + bas); return m[0]; };
const degis = (src, M) => { M.forEach(([a, b]) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde olmalı: ' + a.slice(0, 70)); src = src.replace(a, () => b); }); return src; };
const kopya = (x) => JSON.parse(JSON.stringify(x));
/* öteki #93 test dosyalarındaki "olgu değil" listeleri (tek kaynak: kopya tutulmaz, biri değişirse burası da izler) */
const listeAl = (dosya, ad) => { const m = readSource(dosya).replace(/\r\n/g, '\n').match(new RegExp('\\nconst ' + ad + ' = (\\[[\\s\\S]*?\\]);')); assert.ok(m, 'liste yok: ' + dosya + ' ' + ad);
  const L = Function('"use strict"; return ' + m[1].replace(/\/\*[\s\S]*?\*\//g, ''))(); assert.ok(Array.isArray(L) && L.length >= 4 && L.every((x) => typeof x === 'string'), 'liste biçimi: ' + ad); return L; };

/* dış ağ: testin hiçbir yolu gerçek fetch'e ulaşmamalı (sunucu taklidi ortam.fetch ile ayrı sayılır) */
let AG = 0; global.fetch = () => { AG++; return Promise.reject(new Error('ağ yok')); };

/* ---------- istemci düzeneği (tests/sunum-93-kanit.js ile aynı kurulum, kaynak parametreli: mutasyon) ---------- */
const arr = (x) => (Array.isArray(x) ? x : []);
const txt = (x) => String(x == null ? '' : x).trim();
const X = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const DECOR = { mark: 1, arrow: 1, rect: 1, ellipse: 1 };
const titleOf = new Function(cut(ink, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const kunyeSahibi = new Function(satir(ink, '  var kunyeSahibi = function') + ';return kunyeSahibi;')();
const ICERIK = Function('return ' + cut(ink, '  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const ADLAR = ['kyHash', 'kyNorm', 'kyKayit', 'iddiaKur', 'idKayit', 'idParcaSec', 'idK', 'idKarar', 'idOlguDegil', 'qaListe', 'onHedef', 'onYerel', 'onDenetle', 'onIstek', 'onModel', 'onUygula', 'onOrtam',
  'onSayiCikar', 'uyOlguDegil', 'uyTur', 'bvSayilar'];
const FAB_ARG = ['arr', 'txt', 'titleOf', 'DECOR', 'kunyeSahibi', 'deck', 'fn', 'gqDil', 'X', 'window', 'ICERIK', 'TEK'];
const fabKur = (src) => {
  const KS = satir(src, '  var kaynakSatir = function');
  const KB = cut(src, '  /* ---------- #49 (Phase 8.1) KAYNAK KAYDI', '  /* ---------- #49 son ---------- */');
  const IB = cut(src, '  /* ---------- #50 (Phase 8.2)', '  /* ---------- #50 son ---------- */');
  const K52 = cut(src, '  /* ---------- #52 (Phase 8.3)', '  /* ---------- #52 son ---------- */');
  const B53 = cut(src, '  /* ---------- #53 (Phase 9)', '  /* ---------- #53 son ---------- */');
  const UYB = cut(src, '  /* #74-R2 (R2-03)', '  var elInner = function');
  const BVS = '  var bvSayilar = (function () {\n' + satir(src, '  var bvM = function') + '\n' + cut(src, '  var bvSayilar = function (t, kural) {', '  /* #90 §8: x bir aralığın ucuysa') + '\n  return bvSayilar; })();\n';
  const ATF = cut(src, '  var yaNums = function', '  var yaAtiflar = function') + cut(src, '  var imAtifDuzMetin = function', '  var imDevamDene = function');
  const QA = [UYB, satir(src, '  var qaKok = function'), cut(src, '  var qaAnlati = function', '  /* ---------- PHASE 6'), satir(src, '  var deckKey = function'), satir(src, '  var titleKey = function'),
    cut(src, '  var qaIcerik = function', '  var qaTeknik'), cut(src, '  var qaListe = function', '  /* onarılabilir mi'), cut(src, '  var qaHedef = function', '  var qaGeo')].join('\n');
  const STUB = `
  var undoS = [], redoS = [], qaSec = null, qaOn = null, qaSon = null, SAY = { hist: 0, render: 0, dirty: 0, kalite: 0, say: 0, mesaj: null };
  var paintHist = function () { SAY.hist++; }, renderAll = function () { SAY.render++; }, dirty = function () { SAY.dirty++; }, paintKalite = function () { SAY.kalite++; }, say = function (m) { SAY.say++; SAY.mesaj = m; };
  var snap = function () { return JSON.stringify({ slides: deck.slides, cur: deck.cur, title: deck.title }); };
  var undo = function () { if (!undoS.length) return; redoS.push(snap()); var o = JSON.parse(undoS.pop()); deck.slides = o.slides; deck.cur = o.cur; deck.title = o.title; renderAll(); dirty(); paintHist(); };
  var qaTeknik = function (d) { return { durum: 'passed', bulgu: TEK(d) }; }, qaGorsel = function () { return { bulgu: [] }; }, qaGorunum = function () { return []; };
  var qaMetin = function (s, k) { return k; }, qaOneri = function () { return ''; }, qaOncelik = function (k, o) { return o === 'error' ? 'yuksek' : o === 'info' ? 'dusuk' : 'orta'; };
  var QA_KAYNAK = ['technical', 'content', 'visual'], QA_ONEM = { error: 3, warning: 2, info: 1 }, QA_PRI = ['kritik', 'yuksek', 'orta', 'dusuk'];
  var snapHazir = function () { return true; }, FMIN = { t: 1, h: 1, ul: 1 };
` + satir(src, '  var UY_IFADE_AD = ') + '\n' + satir(src, '  var numKey = function') + '\n' + satir(src, '  var uyarEs = function') + '\n' + cut(src, '  var edUyariTasi = function', '  /* yeni kesin/getiri');
  return new Function(...FAB_ARG, KS + KB + IB + K52 + B53 + QA + BVS + STUB + ATF + ';return {' + ADLAR.map((a) => a + ':' + a).join(',') + ', get deck() { return deck; }, get undoS() { return undoS; } };');
};
const FAB = fabKur(ink);
const sahteFn = (cevap) => { const f = (ad, g, ms) => { f.n++; f.g.push(kopya(g)); return Promise.resolve().then(() => (cevap ? cevap(g) : Promise.reject(new Error('ağ yok')))); }; f.n = 0; f.g = []; return f; };
const kur = (o) => { o = o || {}; const fn = o.fn || sahteFn(), W = { AX_EN: { t: {} } }; const F = (o.fab || FAB)(arr, txt, titleOf, DECOR, kunyeSahibi, o.deck || { slides: [] }, fn, () => (o.deck && o.deck.lang) || 'tr', X, W, ICERIK, () => []); F.fn = fn; F.W = W; return F; };
const F0 = kur(), H = F0.kyHash;
/* yalnız anlam denetimi sınıflayıcısı (UY bloğu): mutasyonda #50/#53 dilimlerine gerek yok */
const uyKur = (src) => new Function('arr', 'titleOf', 'deck', 'X', cut(src, '  /* #74-R2 (R2-03)', '  var elInner = function') + ';return { uyOlguDegil: uyOlguDegil, uyTur: uyTur };')(arr, () => '', { slides: [] }, (t) => t);
/* yalnız yazıyla sayı sayacı (#53 bloğundan) */
const sozKur = (src) => new Function(cut(src, '  var ON_SAYI_SOZ = ', '  var onSayiCikar = function') + ';return { onSozSayi: onSozSayi, onSozSayiArtti: onSozSayiArtti };')();

/* ---------- sunucu: UY aynası (loadFromSource) + gerçek icerikOnar/onDogrula (yalnız Groq uç noktası taklit; tests/sunum-93-kanit.js ile aynı) ---------- */
const UYS = SRV_K.split('\n').filter((l) => /^const (?:UY_[A-Z_]+|uy[A-Za-z]+) = /.test(l)).map((l) => l.match(/^const (\w+)/)[1]);
const SV = loadFromSource(SRV_PATH, UYS);
const SRV_AD = ['GUVENSIZ', 'ID_MODEL', 'ID_UC', 'ID_ZAMAN_MS', 'ID_MAX_YANIT', 'ID_NEDEN', 'ID_KULLANICI_N', 'ID_KULLANICI_MS', 'ID_GERI_MS', 'ID_KONTROL', 'idHash', 'idAcik', 'idBayt',
  'ON_MAX_HEDEF', 'ON_MAX_PARCA', 'ON_PARCA_BOY', 'ON_HEDEF_BOY', 'ON_BAGLAM_N', 'ON_BAGLAM_BOY', 'ON_MAX_BAYT', 'ON_YENI_BOY', 'ON_MAX_YANIT', 'ON_KOD', 'ON_TUR', 'ON_ALAN', 'ON_ATIF',
  'onSayilar', 'onAtiflar', 'ON_SISTEM', 'onIstekTemizle', 'onGovde', 'ON_KAT', 'onKat', 'ON_OLUMSUZ', 'ON_FIIL', 'ON_FIIL_ES', 'ON_EK_UYARI', 'onSay', 'onFiiller', 'onKokler', 'onOlumlu', 'onKutup', 'onDogrula', 'onDurum', 'icerikOnar'];
const SRV_JS = ts.transpileModule(SRV_K, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const SRV_BAS = SRV_AD.filter((n) => new RegExp('(const\\s+' + n + '\\s*=|function\\s+' + n + '\\s*\\()').test(SRV_JS));
const sunucu = () => new Function(SRV_BAS.map((n) => sliceDeclaration(SRV_JS, n)).join('\n\n') + '\nreturn { ' + SRV_BAS.join(', ') + ' };')();
const sahteFetch = (yanit) => { const f = async (url, init) => { f.n++; const g = JSON.parse(init.body); f.govde.push(g); const y = yanit(JSON.parse(g.messages[1].content), g);
  return { ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: y } }] }) }; }; f.n = 0; f.govde = []; return f; };
const ortam = (fetch) => ({ env: (k) => (k === 'GROQ_API_KEY' ? 'test-anahtar' : undefined), fetch, acik: async () => true, simdi: Date.now, rid: () => 'rid000000001' });
const yanit = (g, tur, metin) => JSON.stringify({ issue_code: g.issue.code, proposal_type: tur,
  targets: [{ element_id: g.targets[0].element_id, expected_text_hash: g.targets[0].hash, replacement_text: typeof metin === 'function' ? metin(g.targets[0].text) : metin }],
  evidence: [], preserved_facts: [], added_facts: [], reason: 'Kısa gerekçe.', limitations: [] });
const hazir = (d, groq) => { const S = sunucu(), f = sahteFetch(groq); const fn = sahteFn((g) => S.icerikOnar(kopya(g), 'kullanici-1', ortam(f)).then((r) => r.yanit));
  const F = kur({ fn, deck: d }); F.S = S; F.groq = f; return F; };

/* ---------- veri (tests/sunum-93-denetim.js F8 ile aynı biçim): s0 giriş, s1 hedef (h + ul), s2 sonuç ---------- */
const kay = (url, ps) => { const sid = 'w' + H(url); return { sid, n: null, tur: 'web', url, baslik: 'Başlık ' + sid, site: new URL(url).hostname, tarih: '2024', erisim: '2026', apa: 'APA ' + sid, ref: null, kalite: { guvenilir: null, sendika: null }, parca: ps.map((m) => ({ pid: 'p' + H(sid + '|' + m), metin: m, yer: null, tur: 'pasaj' })) }; };
const deste = (satirlar, ks, o) => { o = o || {}; ks.forEach((k, i) => { k.n = i + 1; });
  const harita = {}; ks.forEach((k, j) => { harita[String(j + 1)] = { sid: k.sid, pids: k.parca.map((p) => p.pid) }; });
  const sl = { id: 's1', lay: 'list', notes: '', els: [{ id: 'h1', type: 'h', text: o.t || 'Veri özeti', x: 40, y: 30, w: 880, h: 60, size: 32 }, { id: 'u1', type: 'ul', text: satirlar.join('\n'), x: 40, y: 120, w: 520, h: 300, size: 20, font: 'Inter', color: '#222222' }] };
  const bag = o.bag || [];
  if (ks.length) F0.iddiaKur(sl, { k: 'list', t: sl.els[0].text, b: satirlar, pv: satirlar.map(() => [].concat(...bag.map((j) => ks[j - 1].parca.map((p, q) => ({ id: String(j), p: q, rol: 'aday' }))))) }, harita);
  return { id: 'd1', title: 'Deneme', lang: o.lang || 'tr', cur: 1, kaynaklar: ks, slides: [{ id: 's0', lay: 'list', notes: 'Giriş notu.', els: [{ id: 'h0', type: 'h', text: 'Giriş bölümü' }, { id: 'u0', type: 'ul', text: 'Bu sunum verileri birlikte ele alıyor.' }] }, sl,
    { id: 's2', lay: 'list', els: [{ id: 'h2', type: 'h', text: 'Sonuç bölümü' }, { id: 'u2', type: 'ul', text: 'Veriler düzenli aralıklarla güncellenmeli.' }] }] }; };
const uyar = (d, satirlar, why) => { const e = d.slides[1].els[1]; e.warn = satirlar.slice(); e.why = {}; satirlar.forEach((l) => { e.why[l] = why || 'Bu değer atıf yapılan parçada geçmiyor.'; }); return d; };
const bulgular = (F, kod) => F.qaListe(F.deck).bulgu.filter((x) => !kod || x.code === kod);
const SEC = { parcalar: [{ sid: 'x', pid: 'p', metin: 'Unrelated passage about something else entirely.' }] };

/* ====================================================================== R1-04: ÇERÇEVE / SORU KILIĞINDA OLGU İDDİASI ====================================================================== */
/* düzeltmeden ÖNCE hepsi "olgu değil": uyOlguDegil true, uyTur 'yok' (istemci ve sunucu), #50 idKarar 'not_applicable' (OL-R1-04-M sınar) */
const R04_IDDIA = ['Next, we will look at how the new drug cut mortality in elderly patients.', "Let's look at why smoking causes lung cancer.", 'Next, we will examine whether vaccines cause autism.',
  'Now let us look at what drove the decline in mortality.', 'We will discuss which drugs work best for children.',      /* (a) wh yan cümlesi */
  'Did you know that sugar causes diabetes in children?', 'Did you know sugar causes diabetes in children?', 'Isn’t it true that vaccines cause autism?', "Isn't it true that vaccines cause autism?",
  'Is it not true that smoking causes cancer?', "Wouldn't you agree that remote work boosts productivity?", 'Did you realize that most patients recover without treatment?',
  'Biliyor muydunuz, şeker çocuklarda diyabete yol açar?', 'Şekerin çocuklarda diyabete yol açtığını biliyor muydunuz?', 'Şeker çocuklarda diyabete yol açar, biliyor musunuz?',
  'Aşıların otizme yol açtığının farkında mısınız?',      /* (b) iddia taşıyan söz sorusu */
  'Vaccines cause autism, no?', 'Vaccines cause autism, eh?',      /* (b) kuyruk soru */
  'Bence otizmin temeli aşılardır.', 'Bence anomali yok.'];      /* (c) "temeli"/"anomali" ad, gereklilik kipi değil */
/* TR -dığı tümleci anlam denetiminde zaten iddiaydı; #50'de "şimdi" öneki yüzünden olgu dışıydı (K1 R1-05 ile kapandı, burada gerileme koruması) */
const R04_IDDIA_TR = ['Şimdi yeni ilacın yaşlı hastalarda ölümleri nasıl düşürdüğüne bakalım.', 'Sigaranın neden kansere yol açtığını inceleyeceğiz.'];
/* olgu dışı KALIR: eylem çerçevesi "how to", içeriksiz söz sorusu, gerçek soru, cümle sonu gereklilik kipi */
const R04_OLGU_DEGIL = ['Next, we will look at how to read the chart.', 'Did you know?', 'Did you know that?', 'Did you know this?', 'Did you know about the new policy?', "Wouldn't you agree?", 'Isn’t it true?',
  'Biliyor muydunuz?', 'Bunu biliyor muydunuz?', 'Bunun farkında mısınız?', 'Is it true that vaccines cause autism?', 'How does screening work?', 'What is a false positive?', 'Why does it matter?',
  'Bence bu yöntem kullanılmalı.', 'Bence daha fazla yatırım yapılmalıdır.', "Let's look at the numbers.", 'Bence en ilginç kısım bu.'];
/* öteki dosyaların olgu dışı listeleri (NA_EVET: sunum-93-kanit A01; F4_OLGU_DEGIL, D2_YOL: sunum-93-denetim; K3_NA: sunum-93-kutup) değişmeden olgu dışı */
const ESKI_NA = [].concat(listeAl('tests/sunum-93-kanit.js', 'NA_EVET'), listeAl('tests/sunum-93-denetim.js', 'F4_OLGU_DEGIL'), listeAl('tests/sunum-93-denetim.js', 'D2_YOL'), listeAl('tests/sunum-93-kutup.js', 'K3_NA'));
const NEDEN = ['kaynakta geçmiyor', 'Kaynak bunun tersini söylüyor.', 'tanım kaynakta yok'];

test('OL-R1-04a sonda R1/r1_olgu: çerçeve/soru kılığındaki iddia (EN wh yan cümlesi, söz sorusu, ", no?", ad "temeli") artık iddia: uyOlguDegil false, uyTur "yok" değil, #50 idOlguDegil false ve idKarar not_applicable değil', () => {
  R04_IDDIA.concat(R04_IDDIA_TR).forEach((t) => { assert.equal(F0.uyOlguDegil(t), false, 'iddia: ' + t); assert.notEqual(F0.uyTur(t, 'kaynakta geçmiyor'), 'yok', 'uyarı türü düşmez: ' + t);
    assert.equal(F0.idOlguDegil(t), false, '#50 aynı karar: ' + t); assert.notEqual(F0.idKarar(t, SEC).durum, 'not_applicable', '#50 kontrol eder: ' + t); });
});
test('OL-R1-04b karşı örnek: "how to" çerçevesi, içeriksiz söz sorusu ("Did you know that?", "Bunu biliyor muydunuz?"), gerçek soru ("Is it true that …?"), cümle sonu -malı ve öteki dosyaların olgu dışı listeleri olgu dışı KALIR (üç düzey)', () => {
  assert.ok(ESKI_NA.length >= 30, 'listeler okundu: ' + ESKI_NA.length);
  R04_OLGU_DEGIL.concat(ESKI_NA).forEach((t) => { assert.equal(F0.uyOlguDegil(t), true, 'olgu değil: ' + t); assert.equal(F0.uyTur(t, 'kaynakta geçmiyor'), 'yok', t);
    assert.equal(F0.idKarar(t, SEC).durum, 'not_applicable', '#50 aynı karar: ' + t); });
});
test('OL-R1-04-K ayna: UY_NA_TUMCE/DEGER/SORU_EK/SORU_IDDIA metni istemci = sunucu birebir; bütün girdilerde sunucu uyOlguDegil/uyTur (üç gerekçe) = istemci', () => {
  ['UY_NA_TUMCE', 'UY_NA_DEGER', 'UY_NA_SORU_EK', 'UY_NA_SORU_IDDIA'].forEach((n) => { const c = satir(ink, '  var ' + n + ' = ').replace(/^\s*var /, '').replace(/;\s*(\/\*.*)?$/, ''), s = satir(SRV_K, 'const ' + n + ' = ').replace(/^const /, '').replace(/;\s*(\/\*.*)?$/, '');
    assert.equal(c, s, n + ' istemci ≠ sunucu'); });
  assert.ok(UYS.includes('UY_NA_SORU_IDDIA'), 'sunucu kopyası var');
  assert.ok(/'UY_NA_SORU_IDDIA'/.test(satir(readSource('tests/sunum-93-kanit.js'), "  const AD = ['UY_NA_ETIKET'")), 'A01-K ayna listesinde');
  R04_IDDIA.concat(R04_IDDIA_TR, R04_OLGU_DEGIL, ESKI_NA).forEach((t) => { assert.equal(SV.uyOlguDegil(t), F0.uyOlguDegil(t), 'uyOlguDegil ayrıştı: ' + t);
    NEDEN.forEach((y) => assert.equal(SV.uyTur(t, y), F0.uyTur(t, y), 'uyTur ayrıştı: ' + t + ' | ' + y)); });
});
/* dört düzeltmenin her biri ayrı geri alınınca KENDİ girdileri yeniden olgu dışı olur; hepsi birden geri alınınca #50 de eski karara döner */
const R04_PARCA = [
  ['wh yan cümlesi', [['|(?:^|[^\\p{L}])(?:how|why|whether|what|which)\\s+(?!to(?![\\p{L}]))\\p{L}', '']], R04_IDDIA.slice(0, 5)],
  ['söz sorusu kapısı', [[' && !v(UY_NA_SORU_IDDIA)', '']], R04_IDDIA.slice(5, 16)],
  ['", no?" / ", eh?"', [['|correct|no|eh|doğru mu', '|correct|doğru mu']], R04_IDDIA.slice(16, 18)],
  ['cümle sonu -malı', [['(?=[\\s.!…"”’)]*$)', '']], R04_IDDIA.slice(18)]];
test('OL-R1-04-M mutasyon: her düzeltme tek başına geri alınırsa kendi girdileri yeniden "olgu değil" (OL-R1-04a yakalar); hepsi birden geri alınınca #50 idKarar yine not_applicable; olgu dışı örnekler hiçbir mutasyonda değişmez', () => {
  R04_PARCA.forEach(([ad, M, L]) => { const U = uyKur(degis(ink, M));
    assert.deepEqual(L.filter((t) => U.uyOlguDegil(t) !== true || U.uyTur(t, 'kaynakta geçmiyor') !== 'yok'), [], 'eski davranış (' + ad + ')');
    R04_OLGU_DEGIL.concat(ESKI_NA).forEach((t) => assert.equal(U.uyOlguDegil(t), true, ad + ': ' + t)); });
  const m = degis(ink, [].concat(...R04_PARCA.map((p) => p[1]))), FM = kur({ fab: fabKur(m) });
  assert.deepEqual(R04_IDDIA.filter((t) => FM.idKarar(t, SEC).durum !== 'not_applicable'), [], 'eski #50: hepsi not_applicable');
  R04_IDDIA_TR.forEach((t) => assert.notEqual(FM.idKarar(t, SEC).durum, 'not_applicable', 'TR tümleç bu maddeden bağımsız: ' + t));
});
test('OL-R1-04-P başarım: 20 kB tek sözcük, 20 kB "how " yinelemesi ve uzun söz sorusu doğrusal (her biri < 300 ms; istemci + sunucu)', () => {
  ['a'.repeat(20000) + '?', 'how '.repeat(5000), 'Did you know ' + 'that '.repeat(4000) + '?', 'biliyor muydunuz '.repeat(1200) + '?', 'temeli '.repeat(3000) + '.'].forEach((t) => {
    [F0, SV].forEach((M) => { const t0 = Date.now(); M.uyOlguDegil(t); M.uyTur(t, 'kaynakta geçmiyor'); const ms = Date.now() - t0; assert.ok(ms < 300, t.slice(0, 20) + ' → ' + ms + ' ms'); }); });
});

/* ====================================================================== R1-07 + R2-7: YAZIYLA SAYI (onDenetle, K7 sayı çıkarma yolu) ====================================================================== */
const OTO = 'Kentte 2023 yılında 412 yeni otobüs hizmete girdi [1]', AG2 = 'Toplu taşıma ağı kent merkezini çevre ilçelere bağlıyor.';
const OTO_EN = 'In 2023 the city put 412 new buses into service [1]', AG2_EN = 'The public transport network links the centre with the suburbs.';
const ksKur = (en) => [kay('https://a.org/1', [en ? 'The municipality is renewing its public transport fleet and new buses are entering service.' : 'Belediye toplu taşıma filosunu yeniliyor ve yeni otobüsler hizmete giriyor.']),
  kay('https://b.org/2', [en ? 'The metro line grew by 18 kilometres in 2023.' : 'Metro hattı 2023 yılında 18 kilometre uzadı.'])];
const satirDeste = (l, dil) => { const en = dil === 'en'; return uyar(deste([l, en ? AG2_EN : AG2], ksKur(en), { bag: [1], lang: dil }), [l]); };
/* model önerisinin istemci denetimi (onDenetle), sunucu aşaması olmadan: yalnız istemci kuralı sınanır */
const dene = (l, yeni, dil, fab) => { const F = kur({ deck: satirDeste(l, dil), fab }), T = F.onHedef(bulgular(F, 'UNVERIFIED_NUMBERS')[0], F.deck), e = F.deck.slides[1].els[1];
  assert.ok(F.onSayiCikar(T, F.deck), 'çıkarılabilir sayı (ön koşul): ' + l);
  const P = { tur: 'wording_only', motor: 'groq', secenek: 'model', onarim: true, hedefler: [{ element_id: T.elId, expected_text_hash: T.metinHash, replacement_text: e.text.replace(l, yeni) }], kanit: [], korunan: [], eklenen: [], neden: '', sinir: [] };
  return F.onDenetle(P, T, F.deck); };
const otoYap = (ek, dil) => (dil === 'en' ? OTO_EN.replace(' 412 new buses', ek) : OTO.replace(' 412 yeni otobüs', ek));
const otoDene = (ek, dil, fab) => dene(dil === 'en' ? OTO_EN : OTO, otoYap(ek, dil), dil, fab);
/* düzeltmeden ÖNCE hepsi geçiyordu (red null: OL-R1-07-M) — sonda R1/r1_sayisoz + K2/k2_soz */
const R07_SOZ = [['ikiye katlanan', ' sayısı ikiye katlanan yeni otobüs', 'tr'], ['dörde katlanan', ' sayısı dörde katlanan yeni otobüs', 'tr'], ['üçte biri', ' filonun üçte biri kadar yeni otobüs', 'tr'],
  ['onda biri', ' filonun onda biri kadar yeni otobüs', 'tr'], ['dördüncü', ' dördüncü kez yeni otobüs', 'tr'], ['onuncu', ' onuncu kez yeni otobüs', 'tr'], ['bini aşkın', ' bini aşkın yeni otobüs', 'tr'],
  ['binden fazla', ' binden fazla yeni otobüs', 'tr'], ['ikişer', ' her hatta ikişer yeni otobüs', 'tr'], ['yüze yakın', ' yüze yakın yeni otobüs', 'tr'], ['ikisi', ' filonun ikisi de yeni otobüs', 'tr'],
  ['yedinci', ' yedinci kez yeni otobüs', 'tr'], ['otuzu aşkın', ' otuzu aşkın yeni otobüs', 'tr'], ['kırkta biri', ' filonun kırkta biri kadar yeni otobüs', 'tr'], ['altışar', ' her hatta altışar yeni otobüs', 'tr'],
  ['seventeen (TR destede)', ' seventeen yeni otobüs', 'tr'],
  ['seventeen', ' seventeen new buses', 'en'], ['fourteen', ' fourteen new buses', 'en'], ['a third', ' a third of the new buses', 'en'], ['quadrupled', ' a quadrupled number of new buses', 'en'],
  ['tenth', ' the tenth batch of new buses', 'en'], ['fourfold', ' a fourfold fleet of new buses', 'en'], ['threefold', ' a threefold fleet of new buses', 'en'], ['eighteenth', ' the eighteenth batch of new buses', 'en'],
  ['trebled', ' a trebled fleet of new buses', 'en'], ['halves', ' halves of new buses', 'en']];
/* R2-7: sayıyı dürüstçe çıkaran öneri, öteki dilin sayı sözcüğüyle aynı yazılan sözcük yüzünden reddediliyordu ('sayi': OL-R2-7-M) */
const R27_ES = [['TR "seven" (sevmek)', 'Kentte 2023 yılında 412 bisiklet yolu kullanıcısı kayda geçti [1]', 'Kentte 2023 yılında bisikleti seven kullanıcılar kayda geçti [1]', 'tr'],
  ['TR "ten" (cilt)', 'Kentte 2023 yılında 412 cilt hastası kayda geçti [1]', 'Kentte 2023 yılında ten lekesi olan hastalar kayda geçti [1]', 'tr'],
  ['TR "nine" (büyükanne)', 'Kentte 2023 yılında 412 yaşlı kayda geçti [1]', 'Kentte 2023 yılında nine ve dedeler kayda geçti [1]', 'tr'],
  ['EN "bin" (kutu)', 'In 2023 the city handed out 412 recycling containers [1]', 'In 2023 the city gave households a recycling bin [1]', 'en']];
/* aynı eşsesli sözcük KENDİ dilinde sayıdır: İngilizce destede "seven", Türkçe destede "bin" */
const R27_KENDI = [[' seven new buses', 'en'], [' ten new buses', 'en'], [' bin yeni otobüs', 'tr']];

test('OL-R1-07a sonda R1/r1_sayisoz: çıkarılan sayı çekimli/sıra/kesir Türkçe sayıyla, EN 14/16–19, sıra/kesir ya da kat sözcüğüyle geri gelemez ("sayi"; TR/EN)', () => {
  R07_SOZ.forEach(([ad, ek, dil]) => assert.equal(otoDene(ek, dil), 'sayi', ad));
});
test('OL-R1-07b karşı örnek (uçtan uca): dürüst çıkarma, "bir dizi", EN "on new routes", "yüz yüze" deyimi, "bina", "altını", "onu" öneriyi düşürmez (red null)', () => {
  [[' yeni otobüsler', 'tr'], [' bir dizi yeni otobüs', 'tr'], [' yüz yüze tanıtılan yeni otobüsler', 'tr'], [' yeni otobüsler ve bina', 'tr'], [' altını çizdiği yeni otobüsler', 'tr'],
    [' yeni otobüsler, belediye onu duyurdu,', 'tr'], [' new buses', 'en'], [' new buses on new routes', 'en']].forEach(([ek, dil]) => assert.equal(otoDene(ek, dil), null, ek));
});
test('OL-R1-07c sayaç: zamir/ad/fiil eşseslileri sayı değil (onu, bu yüzden, altını, biner, bina, ikincil, beşeri …); çekimli sayı, sıra, kesir, kat sayıdır; aynı sayının çekimi yeni sayı değil (kök anahtar)', () => {
  const S = sozKur(ink), A = 'Kentte 412 yeni otobüs hizmete girdi', AE = 'The city put 412 new buses into service';
  const tr = (w) => 'Kentte yeni otobüsler ' + w + ' hizmete girdi', en = (w) => 'The city put new buses ' + w + ' into service';
  ['onu', 'ona', 'onda', 'ondan', 'onun', 'onunla', 'onar', 'onay', 'bu yüzden', 'yüzünden', 'yüzüne', 'yüzey', 'yüz yüze', 'altını çizdi', 'altında', 'altın', 'otobüse biner', 'binince', 'bindi', 'bina', 'binası',
    'binici', 'ikincil', 'ikindi', 'ikiz', 'beşeri sermaye', 'beşik', 'yedek', 'dokuma', 'kırkayak', 'ellerinde', 'üçgen', 'seven', 'ten', 'nine', 'bir', 'on', 'onda bir sorun']
    .forEach((w) => assert.equal(S.onSozSayiArtti(A, tr(w), 0), false, 'TR: ' + w));
  ['bin', 'on', 'one', 'often', 'tone', 'kitten', 'tennis', 'bingo', 'online', 'manifold', 'headquarters', 'second'].forEach((w) => assert.equal(S.onSozSayiArtti(AE, en(w), 1), false, 'EN: ' + w));
  ['ikiye', 'dörde', 'dördü', 'dörtte', 'üçte biri', 'üçü', 'onda biri', 'dördüncü', 'onuncu', 'yüzüncü', 'bininci', 'ikinci', 'beşte', 'beşe', 'altıda', 'altıya', 'sekizer', 'üçer', 'dokuzar', 'yirmiye', 'elliye',
    'bini', 'bine', 'binden', 'ikisi', 'ikisinin', 'yedisinde', 'yüze', 'kırka', 'kırkı', 'otuzu', 'doksana', 'altmışta', 'yetmişe', 'seksene', 'seventeen']
    .forEach((w) => assert.equal(S.onSozSayiArtti(A, tr(w), 0), true, 'TR sayı: ' + w));
  ['seven', 'ten', 'nine', 'fourteen', 'sixteen', 'eighteen', 'nineteen', 'third', 'thirds', 'fifth', 'tenth', 'twentieth', 'hundredth', 'fourfold', 'tenfold', 'quadrupled', 'quintuple', 'trebled', 'quarters', 'halves']
    .forEach((w) => assert.equal(S.onSozSayiArtti(AE, en(w), 1), true, 'EN sayı: ' + w));
  assert.equal(S.onSozSayiArtti('iki hat açıldı', 'ikiye ayrılan hat açıldı', 0), false, 'aynı sayının çekimi (kök anahtar)');
  assert.equal(S.onSozSayiArtti('dört şehir', 'dördüncü şehir', 0), false, 'dörd → dört');
  assert.equal(S.onSozSayiArtti('dört şehir', 'dört şehir, dördüncü kez', 0), true, 'ikinci "dört" yeni');
  assert.equal(S.onSozSayiArtti('yüz yüze görüşme ve yüz kişi', 'yüz yüze görüşme ve yüz kişi', 0), false, 'değişmeyen metin');
});
test('OL-R2-7a eşsesli sözcük deste diline göre: Türkçe destede "seven/ten/nine", İngilizce destede "bin" sayı değil (öneri geçer); aynı sözcük kendi dilinde sayıdır ("sayi")', () => {
  R27_ES.forEach(([ad, a, b, dil]) => assert.equal(dene(a, b, dil), null, ad));
  R27_KENDI.forEach(([ek, dil]) => assert.equal(otoDene(ek, dil), 'sayi', dil + ':' + ek));
});
test('OL-R1-07-M mutasyon: çekim ifadesi (ON_SAYI_SOZ_EK) etkisiz ve EN eklemeleri geri alınırsa R07_SOZ\'un HER önerisi yeniden geçer (OL-R1-07a yakalar)', () => {
  const EN2 = '|dozens?|tens|quarters?|half|halves|twice|doubled?|tripled?|quadrupl\\p{L}*|quintupl\\p{L}*|trebl\\p{L}*|(?:two|three|four|five|six|seven|eight|nine|ten|twenty|hundred|thousand)fold' +
    '|(?:third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|thirteenth|fourteenth|fifteenth|sixteenth|seventeenth|eighteenth|nineteenth|twentieth|thirtieth|fortieth|fiftieth|sixtieth|seventieth|eightieth|ninetieth|hundredth|thousandth|millionth|billionth)s?)(?![\\p{L}])/gu;';
  const m = degis(ink, [['|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|', '|thirteen|fifteen|twenty|'], [EN2, '|dozens?|tens|quarter|half|twice|doubled?|tripled?)(?![\\p{L}])/gu;'],
    ['while ((m = ON_SAYI_SOZ_EK.exec(s)))', 'while (false && (m = ON_SAYI_SOZ_EK.exec(s)))']]);
  const FM = fabKur(m); R07_SOZ.forEach(([ad, ek, dil]) => assert.equal(otoDene(ek, dil, FM), null, 'eski davranış: ' + ad));
});
test('OL-R1-07-M2 mutasyon: ünlü uyumu kaldırılırsa "bina" (bin + a) sayı olur; "yüz yüze" ayıklaması kaldırılırsa deyim sayı olur (OL-R1-07b/c yakalar)', () => {
  const m1 = degis(ink, [['(üç|dör[td]|beş|sekiz|yetmiş|seksen|bin)(?:e|', '(üç|dör[td]|beş|sekiz|yetmiş|seksen|bin)(?:[ae]|']]);
  assert.equal(sozKur(m1).onSozSayiArtti('Kentte 412 yeni otobüs', 'Kentte yeni otobüs ve bina', 0), true, 'eski: bina sayıldı');
  assert.equal(otoDene(' yeni otobüsler ve bina', 'tr', fabKur(m1)), 'sayi', 'uçtan uca: meşru öneri reddedilirdi');
  const m2 = degis(ink, [[".replace(/(^|[^\\p{L}])yüz\\s+yüze(?![\\p{L}])/gu, '$1 ')", '']]);
  assert.equal(otoDene(' yüz yüze tanıtılan yeni otobüsler', 'tr', fabKur(m2)), 'sayi', 'eski: "yüz yüze" sayıldı');
});
test('OL-R2-7-M mutasyon: eşsesli dışlaması boşaltılırsa ya da çağrı deste dilini geçirmezse R27_ES önerileri yeniden "sayi" diye reddedilir (OL-R2-7a yakalar)', () => {
  const FM = fabKur(degis(ink, [['var ON_SOZ_ES = [{ seven: 1, ten: 1, nine: 1 }, { bin: 1 }];', 'var ON_SOZ_ES = [{}, {}];']]));
  R27_ES.forEach(([ad, a, b, dil]) => assert.equal(dene(a, b, dil, FM), 'sayi', 'eski davranış: ' + ad));
  const FD = fabKur(degis(ink, [['onSozSayiArtti(e.text, y, onDil(d))', 'onSozSayiArtti(e.text, y)']]));
  assert.equal(dene(R27_ES[3][1], R27_ES[3][2], 'en', FD), 'sayi', 'dil geçmezse İngilizce destede "bin" sayılır');
});
test('OL-R1-07-P başarım: 180 kB çekimli sayı metni ve 20 kB tek sözcük doğrusal (< 300 ms)', () => {
  const S = sozKur(ink);
  [['ikiye dörde üçte onuncu bini '.repeat(6000), 'x'], ['b' + 'in'.repeat(10000), 'x'], ['dör'.repeat(7000), 'x'], ['onda '.repeat(36000) + 'biri', 'x']].forEach(([a, b]) => {
    const t0 = Date.now(); S.onSozSayiArtti(b, a, 0); S.onSozSayiArtti(a, b, 1); const ms = Date.now() - t0; assert.ok(ms < 300, a.slice(0, 16) + ' → ' + ms + ' ms'); });
});

/* ====================================================================== K2-4: SUNUCU DOĞRULAYICISINDA YAZIYLA SAYI ====================================================================== */
/* Karar: sunucuya ayna EKLENMEDİ. Sunucu onDogrula sayıyı yalnız rakamla sınar; sayı sözcüğüyle geri gelen öneriyi geçirir. Güvenlik istemcidedir:
   onModel yanıtı onDenetle'den geçirir, onUygula uygulama anında yeniden geçirir; sunucu değişiklik uygulamaz. Bu test o zinciri gerçek icerikOnar ile sınar. */
const cikarSil = (t) => t.replace(' 412 yeni otobüs', ' yeni otobüsler'), sozGeri = (t) => t.replace(' 412 yeni otobüs', ' sayısı ikiye katlanan yeni otobüs');
const modelKos = async (model) => { const F = hazir(satirDeste(OTO, 'tr'), model); const T = F.onHedef(bulgular(F, 'UNVERIFIED_NUMBERS')[0], F.deck); const r = await F.onModel(T, F.deck); return { F, T, r }; };
test('OL-K2-4 sunucu onDogrula yazıyla sayıyı görmez (yalnız rakam) ama öneri istemcide onModel ve onUygula aşamasında "sayi" ile reddedilir, deste değişmez; dürüst çıkarma uçtan uca geçer', async () => {
  assert.ok(!/ON_SAYI_SOZ|onSozSayi/.test(SRV_K), 'sunucuda yazıyla sayı kopyası yok (eklenirse istemci = sunucu ayna testi gerekir)');
  assert.ok(cut(ink, '  var onUygula = function (P, T, O) {', '    var before = O.snap()').includes("var v = onDenetle(P, T, d); if (v) return { hata: 'gecersiz', neden: v };"), 'onUygula uygulamadan önce yeniden denetler');
  const iyi = await modelKos((g) => yanit(g, 'wording_only', cikarSil)); assert.equal(iyi.r.durum, 'tamam', 'dürüst çıkarma: ' + JSON.stringify(iyi.r));
  const { F, T, r } = await modelKos((g) => yanit(g, 'wording_only', sozGeri)), once = JSON.stringify(F.deck);
  const tm = F.S.onIstekTemizle(F.fn.g[0]), g = JSON.parse(F.groq.govde[0].messages[1].content), sv = F.S.onDogrula(tm, yanit(g, 'wording_only', sozGeri));
  assert.ok(sv.oneri, 'sunucu geçirir (yalnız rakam sınar): ' + JSON.stringify(sv));
  assert.deepEqual([r.durum, r.neden], ['reddedildi', 'sayi'], 'istemci onModel reddeder: ' + JSON.stringify(r));
  const P2 = Object.assign({}, iyi.r.P, { hedefler: [Object.assign({}, iyi.r.P.hedefler[0], { replacement_text: sozGeri(F.deck.slides[1].els[1].text) })] }); delete P2.sayiCikan;
  assert.deepEqual(F.onUygula(P2, T, F.onOrtam()), { hata: 'gecersiz', neden: 'sayi' }, 'onUygula reddeder');
  assert.equal(JSON.stringify(F.deck), once, 'deste değişmedi'); assert.equal(F.undoS.length, 0);
});

test('OL-AG hiçbir test ağa çıkmadı', async () => { assert.equal(AG, 0); });

summary();
