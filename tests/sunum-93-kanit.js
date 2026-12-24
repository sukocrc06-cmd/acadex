/* ==========================================================================
   ACADEX — #93 KANIT ÇÖZÜMLEME (tests/sunum-93-kanit.js)

   NEDEN VAR (06–07.12.2026, canlı v92 denetimi: Medical 12 asetat, Güneş 12 asetat, Rönesans 12 asetat):
     - "Doğrulanmadı" tek bir torbaydı: geçiş cümlesi ("Şimdi sonuçlara bakalım"), bölüm etiketi ve açık görüş de sayı uyarısı gibi sayılıyordu;
       kanıt kontrolünün "destekleniyor" dediği satır hâlâ sarı uyarı taşıyordu (iki ayrı karar birbirini görmüyordu).
     - Sayı asetatın KENDİ kaynağında yoksa satır hep uyarılıyordu; değeri aynı bağlamla veren kaynak destede olsa bile bağ düzeltilmiyordu.
     - Tersine: değer başka bir iddia için başka kaynakta geçiyorsa (canlı Medical: "77% — PPV in SARS-CoV-2 city screening" sayıyı hiç
       tartışmayan kaynaklara atıflıydı) atıf "sayıyı içeren kaynağa" çıplak sayı eşleşmesiyle taşınabiliyordu.
     - Kanıtsız sayıda modelin önerdiği "(kaynaklarla doğrulanmadı)" etiketi uygulanıp geri alınıyor, bulgu "başarısız" diye kara listeye giriyordu;
       sayıyı çıkaran dürüst öneri ise "sayı korunmamış" diye reddediliyordu.
     - Doğrulanmamış SAYI taşıyan deste "hazır (uyarılı)" diye teslim edilebiliyordu.
   Senaryo kimlikleri görev sözleşmesindeki adlardır: A01 (olgu değil), A02 (aynı sayı, başka iddia), A06 (kanıtsız sayı: mevcut kaynak → atıf;
   yoksa sayıyı çıkaran denetimli öneri; o da yoksa bulgu kalır), A07 (yanlış atıf → doğru mevcut kaynak), A08 (hiçbir yol kaynak/sayı/adres/atıf
   eklemez), A11 (kapı dürüstlüğü), C06 (güvenli seçenek: kalan ifade denetlenmemiş iddia), C09 (denetimden geçmeyen öneri uygulanmaz).
   A: saf dilim (istemci) · S: sunucu (gerçek icerikOnar/Deno.serve yolu, Gemini/Groq/Tavily TAKLİT) · C: gerçek Chrome (yoksa ATLANDI,
   geçti sayılmaz). Taklit model ve sentetik kaynak parçaları denetim kurallarının davranışını kanıtlar; canlı model/üretim başarısını KANITLAMAZ.
   Çalıştırma:  node tests/sunum-93-kanit.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const ts = require('typescript');
const { makeRunner, readSource, sliceDeclaration, loadFromSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, duzenek } = require('./_capraz-duzenek.js');

const ink = readSource('js/acadex-ink.js');
const SRV_PATH = 'supabase/functions/sunum-research/index.ts';
const SRV_K = readSource(SRV_PATH);
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'dilim yok: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'dilim sonu yok: ' + b.slice(0, 60)); return src.slice(i, j); };
const satir = (src, bas) => { const m = src.match(new RegExp(bas.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^\\n]+')); assert.ok(m, 'satır yok: ' + bas); return m[0]; };
const degis = (src, M) => { M.forEach(([a, b]) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde olmalı: ' + a.slice(0, 70)); src = src.replace(a, () => b); }); return src; };
const kopya = (x) => JSON.parse(JSON.stringify(x));
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, '');
const SRV = derle(SRV_K);

/* dış ağ: testin hiçbir yolu gerçek fetch'e ulaşmamalı */
let AG = 0; global.fetch = () => { AG++; return Promise.reject(new Error('ağ yok')); };

/* ---------- istemci düzeneği: #49 + #50 + #52 + #53 blokları ve gerçek QA dilimleri (tests/sunum-akilli-onarim.js ile aynı kurulum) ---------- */
const arr = (x) => (Array.isArray(x) ? x : []);
const txt = (x) => String(x == null ? '' : x).trim();
const X = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const DECOR = { mark: 1, arrow: 1, rect: 1, ellipse: 1 };
const titleOf = new Function(cut(ink, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const kunyeSahibi = new Function(satir(ink, '  var kunyeSahibi = function') + ';return kunyeSahibi;')();
const KS = satir(ink, '  var kaynakSatir = function');
const KB = cut(ink, '  /* ---------- #49 (Phase 8.1) KAYNAK KAYDI', '  /* ---------- #49 son ---------- */');
const IB = cut(ink, '  /* ---------- #50 (Phase 8.2)', '  /* ---------- #50 son ---------- */');
const K52 = cut(ink, '  /* ---------- #52 (Phase 8.3)', '  /* ---------- #52 son ---------- */');
const B53 = cut(ink, '  /* ---------- #53 (Phase 9)', '  /* ---------- #53 son ---------- */');
const ICERIK = Function('return ' + cut(ink, '  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const UYB = cut(ink, '  /* #74-R2 (R2-03)', '  var elInner = function');
/* bvM dışarı sızmaz: qaIcerik içindeki 'typeof bvM' korumalı denetimler (qzBulgu, zmBulgu) bu düzenekte dilimlenmedi */
const BVS = '  var bvSayilar = (function () {\n' + satir(ink, '  var bvM = function') + '\n' + cut(ink, '  var bvSayilar = function (t, kural) {', '  /* #90 §8: x bir aralığın ucuysa') + '\n  return bvSayilar; })();\n';
const ATF = cut(ink, '  var yaNums = function', '  var yaAtiflar = function') + cut(ink, '  var imAtifDuzMetin = function', '  var imDevamDene = function');
const QA = [UYB, satir(ink, '  var qaKok = function'), cut(ink, '  var qaAnlati = function', '  /* ---------- PHASE 6'), satir(ink, '  var deckKey = function'), satir(ink, '  var titleKey = function'),
  cut(ink, '  var qaIcerik = function', '  var qaTeknik'), cut(ink, '  var qaListe = function', '  /* onarılabilir mi'), cut(ink, '  var qaHedef = function', '  var qaGeo')].join('\n');
const STUB = `
  var undoS = [], redoS = [], qaSec = null, qaOn = null, qaSon = null, SAY = { hist: 0, render: 0, dirty: 0, kalite: 0, say: 0, mesaj: null };
  var paintHist = function () { SAY.hist++; }, renderAll = function () { SAY.render++; }, dirty = function () { SAY.dirty++; }, paintKalite = function () { SAY.kalite++; }, say = function (m) { SAY.say++; SAY.mesaj = m; };
  var snap = function () { return JSON.stringify({ slides: deck.slides, cur: deck.cur, title: deck.title }); };
  var undo = function () { if (!undoS.length) return; redoS.push(snap()); var o = JSON.parse(undoS.pop()); deck.slides = o.slides; deck.cur = o.cur; deck.title = o.title; renderAll(); dirty(); paintHist(); };
  var qaTeknik = function (d) { return { durum: 'passed', bulgu: TEK(d) }; }, qaGorsel = function () { return { bulgu: [] }; }, qaGorunum = function () { return []; };
  var qaMetin = function (s, k) { return k; }, qaOneri = function () { return ''; }, qaOncelik = function (k, o) { return o === 'error' ? 'yuksek' : o === 'info' ? 'dusuk' : 'orta'; };
  var QA_KAYNAK = ['technical', 'content', 'visual'], QA_ONEM = { error: 3, warning: 2, info: 1 }, QA_PRI = ['kritik', 'yuksek', 'orta', 'dusuk'];
  var snapHazir = function () { return true; }, FMIN = { t: 1, h: 1, ul: 1 };
` + satir(ink, '  var UY_IFADE_AD = ') + '\n' + satir(ink, '  var numKey = function') + '\n' + satir(ink, '  var uyarEs = function') + '\n' + cut(ink, '  var edUyariTasi = function', '  /* yeni kesin/getiri');
const ADLAR = ['kyHash', 'kyNorm', 'kyCapa', 'kyKayit', 'iddiaKur', 'iddiaTazele', 'idKayit', 'idParcaSec', 'idGuncel', 'idK', 'idKarar', 'idBekci', 'idKokler', 'idOlguDegil', 'idSemantik', 'idSemantikK', 'idSatirDestek', 'kkKullan',
  'qaListe', 'onHedef', 'onYerel', 'onDenetle', 'onSema', 'onIstek', 'onModel', 'onUygula', 'onOrtam', 'onBul', 'onSayilar', 'onAtiflar', 'onSayiCikar', 'onSayiCikan', 'onKaynakDestek', 'onMevcutKanit', 'ON_SAYI', 'ON_RED_TR', 'onarSozluk',
  'uyOlguDegil', 'uyTur', 'uySatir', 'uyVar', 'uyDevir', 'edUyariTasi', 'UY_IFADE_ONERI', 'imAtifDuz', 'imAtifDuzMetin', 'imAtifSonra', 'bvSayilar'];
const FAB_ARG = ['arr', 'txt', 'titleOf', 'DECOR', 'kunyeSahibi', 'deck', 'fn', 'gqDil', 'X', 'window', 'ICERIK', 'TEK'];
const fabKur = (o) => { o = o || {}; return new Function(...FAB_ARG, KS + KB + (o.ib || IB) + K52 + (o.b53 || B53) + (o.qa || QA) + BVS + STUB + ATF + ';return {' + ADLAR.map((a) => a + ':' + a).join(',') +
  ', get deck() { return deck; }, get undoS() { return undoS; }, undo: undo, snap: snap };'); };
const FAB = fabKur();
const sahteFn = (cevap) => { const f = (ad, g, ms) => { f.n++; f.g.push(kopya(g)); return Promise.resolve().then(() => (cevap ? cevap(g) : Promise.reject(new Error('ağ yok')))); }; f.n = 0; f.g = []; return f; };
const kur = (o) => { o = o || {}; const fn = o.fn || sahteFn(), W = { AX_EN: { t: {} } }; const F = (o.fab || FAB)(arr, txt, titleOf, DECOR, kunyeSahibi, o.deck || { slides: [] }, fn, () => (o.deck && o.deck.lang) || 'tr', X, W, ICERIK, () => []); F.fn = fn; F.W = W; return F; };
const F0 = kur(), H = F0.kyHash;

/* ---------- sunucu: gerçek icerikOnar (ad listesiyle), yalnız Groq uç noktası sahte ---------- */
const SRV_AD = ['GUVENSIZ', 'ID_MODEL', 'ID_UC', 'ID_ZAMAN_MS', 'ID_MAX_YANIT', 'ID_NEDEN', 'ID_KULLANICI_N', 'ID_KULLANICI_MS', 'ID_GERI_MS', 'ID_KONTROL', 'idHash', 'idAcik', 'idBayt',
  'ON_MAX_HEDEF', 'ON_MAX_PARCA', 'ON_PARCA_BOY', 'ON_HEDEF_BOY', 'ON_BAGLAM_N', 'ON_BAGLAM_BOY', 'ON_MAX_BAYT', 'ON_YENI_BOY', 'ON_MAX_YANIT', 'ON_KOD', 'ON_TUR', 'ON_ALAN', 'ON_ATIF',
  'onSayilar', 'onAtiflar', 'ON_SISTEM', 'onIstekTemizle', 'onGovde', 'ON_KAT', 'onKat', 'ON_OLUMSUZ', 'ON_FIIL', 'ON_FIIL_ES', 'ON_EK_UYARI', 'onSay', 'onFiiller', 'onKokler', 'onOlumlu', 'onKutup', 'onDogrula', 'onDurum', 'icerikOnar'];
const SRV_JS = ts.transpileModule(SRV_K, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const SRV_BAS = SRV_AD.filter((n) => new RegExp('(const\\s+' + n + '\\s*=|function\\s+' + n + '\\s*\\()').test(SRV_JS));
const sunucu = () => new Function(SRV_BAS.map((n) => sliceDeclaration(SRV_JS, n)).join('\n\n') + '\nreturn { ' + SRV_BAS.join(', ') + ' };')();
const sahteFetch = (yanit) => { const f = async (url, init) => { f.n++; const g = JSON.parse(init.body); f.govde.push(g); const y = yanit(JSON.parse(g.messages[1].content), g);
  return { ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: y } }] }) }; }; f.n = 0; f.govde = []; return f; };
const ortam = (fetch) => ({ env: (k) => (k === 'GROQ_API_KEY' ? 'test-anahtar' : undefined), fetch, acik: async () => true, simdi: Date.now, rid: () => 'rid000000001' });
const yanit = (g, tur, metin, kanit) => JSON.stringify({ issue_code: g.issue.code, proposal_type: tur,
  targets: tur === 'insufficient_evidence' ? [] : [{ element_id: g.targets[0].element_id, expected_text_hash: g.targets[0].hash, replacement_text: typeof metin === 'function' ? metin(g.targets[0].text) : metin }],
  evidence: kanit || [], preserved_facts: [], added_facts: [], reason: 'Kısa gerekçe.', limitations: [] });
/* istemci + GERÇEK sunucu doğrulayıcısı; model = groq(kullanıcı içeriği) */
const hazir = (d, groq) => { const S = sunucu(), f = sahteFetch(groq || (() => { throw new Error('model çağrılmamalıydı'); })); const log = [];
  const fn = sahteFn((g) => S.icerikOnar(kopya(g), 'kullanici-1', ortam(f)).then((r) => { log.push(r.log); return r.yanit; }));
  const F = kur({ fn, deck: d }); F.S = S; F.groq = f; F.log = log; return F; };

/* ---------- veri ---------- */
const kay = (url, ps, o) => { o = o || {}; const sid = o.sid || ('w' + H(url)); let site = ''; try { site = new URL(url).hostname; } catch (e) { site = ''; }
  return { sid, n: null, tur: 'web', url, baslik: o.baslik || 'Başlık ' + sid, site, tarih: '2024', erisim: '2026', apa: 'APA ' + sid, ref: null, kalite: { guvenilir: null, sendika: null }, parca: ps.map((m) => ({ pid: 'p' + H(sid + '|' + m), metin: m, yer: null, tur: 'pasaj' })) }; };
/* deste: s0 giriş, s1 hedef (h + ul), s2 sonuç. bag: satırın iddia kaydına bağlanacak kaynak sıraları (1'den; varsayılan: hiçbiri → iddia kanıtsız) */
const deste = (satirlar, ks, o) => { o = o || {}; ks.forEach((k, i) => { k.n = i + 1; });
  const harita = {}; ks.forEach((k, j) => { harita[String(j + 1)] = { sid: k.sid, pids: k.parca.map((p) => p.pid) }; });
  const sl = { id: 's1', lay: 'list', notes: o.notes || '', els: [{ id: 'h1', type: 'h', text: o.t || 'Veri özeti', x: 40, y: 30, w: 880, h: 60, size: 32 }, { id: 'u1', type: 'ul', text: satirlar.join('\n'), x: 40, y: 120, w: 520, h: 300, size: 20, font: 'Inter', color: '#222222' }] };
  const bag = o.bag || [];
  if (ks.length) F0.iddiaKur(sl, { k: 'list', t: sl.els[0].text, b: satirlar, pv: satirlar.map(() => [].concat(...bag.map((j) => ks[j - 1].parca.map((p, q) => ({ id: String(j), p: q, rol: 'aday' }))))) }, harita);
  return { id: 'd1', title: 'Deneme', lang: o.lang || 'tr', cur: 1, kaynaklar: ks, slides: [{ id: 's0', lay: 'list', notes: 'Giriş notu.', els: [{ id: 'h0', type: 'h', text: 'Giriş bölümü' }, { id: 'u0', type: 'ul', text: 'Bu sunum verileri birlikte ele alıyor.' }] }, sl,
    { id: 's2', lay: 'list', els: [{ id: 'h2', type: 'h', text: 'Sonuç bölümü' }, { id: 'u2', type: 'ul', text: 'Veriler düzenli aralıklarla güncellenmeli.' }] }] }; };
const uyar = (d, satirlar, why) => { const e = d.slides[1].els[1]; e.warn = satirlar.slice(); e.why = {}; satirlar.forEach((l) => { e.why[l] = why || 'Bu değer atıf yapılan parçada geçmiyor.'; }); return d; };
const bulgular = (F, kod) => F.qaListe(F.deck).bulgu.filter((x) => !kod || x.code === kod);
const UVB = (tur) => ({ id: 'UNVERIFIED_NUMBERS@2', code: 'UNVERIFIED_NUMBERS', source: 'content', sources: ['content'], severity: 'warning', slideIndex: 1, els: ['u1'], why: ['test'], cids: [], tur: tur || 'sayi' });
const sayilar = (t) => (String(t).replace(/\[\d+(?:\s*,\s*\d+)*\]/g, ' ').match(/\d+(?:[.,]\d+)*/g) || []);
const atiflar = (t) => (String(t).match(/\[\d+(?:\s*,\s*\d+)*\]/g) || []).join('');
const adres = (t) => /(https?:\/\/|www\.)/i.test(String(t));

/* ====================================================================== A01: OLGU DEĞİL ====================================================================== */
const NA_EVET = ['Şimdi sonuçlara bakalım.', 'Bu bölümde yöntemi ele alacağız.', 'Önce temel kavramları inceleyelim.', 'Bu sunumda üç başlığı tartışıyoruz.', 'Özet', 'Temel kavramlar:', 'Bence bu yaklaşım daha anlaşılır.',
  'Neden önemli?', 'Next, we will turn to the results.', 'In this section we will review the method.', "Let's look at the evidence.", 'Key takeaways', 'In our view, the policy was a mistake.', 'Thank you'];
const NA_HAYIR = ['Giotto yaşamdan çizim tekniğini yeniden başlattı.', 'A sensitive test is usually positive when disease is present.', 'Şimdi 3 sonuca bakalım.', 'Enflasyon 2023 yılında %64 oldu.',
  'Rönesans İtalya’da başladı.', 'We will see that prevalence drives predictive value.', 'Araştırma, yöntemin maliyeti düşürdüğünü gösteriyor.', 'Sanatçılar doğaya sadık tasvirler üretti.', 'Low prevalence lowers the positive predictive value.',
  /* #93 bağımsız denetim (YN/KP) karşı örnekleri: soru/görüş/çerçeve kılığında olgu iddiası iddia KALIR */
  'Antibiyotikler virüsleri öldürür. Peki neden reçete edilir?', 'Aşılar otizme yol açar, değil mi?', 'Bence aşılar otizme neden olur.', 'The vaccine, I think, causes infertility in most women.', 'In our view, mortality doubled after the policy.',
  'In my view, the drug cures cancer in most patients.', 'The CEO personally approved the merger with the rival bank.', 'Personally identifiable data is never stored by the hospital.', 'We examined patients in three hospitals and found the drug ineffective.',
  'Üç hastanedeki hastaları inceledik ve ilacı etkisiz bulduk, sonuçları tartıştık.', 'Bu bölümde Türkiye nüfusunun on yılda ikiye katlandığı ele alınmaktadır.', 'This section presents the first vaccine proven to cure malaria.', 'Next, we will see sales double in every region.', 'Bana göre daha hızlı olan Model X, rakiplerinin tamamını geride bıraktı.'];
test('A01a olgu değil: geçiş, yol haritası, bölüm etiketi, açık görüş ve soru iddia sayılmaz (TR/EN); gerçek iddia, sayılı satır ve tümleç cümlesi ("…dığını", "that …") iddia KALIR', () => {
  NA_EVET.forEach((t) => { assert.equal(F0.uyOlguDegil(t), true, 'olgu değil olmalı: ' + t); assert.equal(F0.idOlguDegil(t), true, '#50 da aynı karar: ' + t); assert.equal(F0.uyTur(t, 'kaynakta geçmiyor'), 'yok', 'uyarı türü yok: ' + t); });
  NA_HAYIR.forEach((t) => { assert.equal(F0.uyOlguDegil(t), false, 'iddia kalmalı: ' + t); });
  assert.equal(F0.idOlguDegil('Giotto yaşamdan çizim tekniğini yeniden başlattı.'), false); assert.equal(F0.idOlguDegil('A sensitive test is usually positive when disease is present.'), false);
  assert.notEqual(F0.uyTur('Giotto yaşamdan çizim tekniğini yeniden başlattı.', 'kaynak bunu söylemiyor'), 'yok', 'çelişki gerekçeli gerçek iddia uyarısını korur');
});
test('A01b uyarılı SAYISIZ satır hiçbir zaman sayı bulgusu üretmez: geçiş cümlesi bulgu vermez; sayısız iddia "ifade" türüyle kalır; sayılı satır "sayi" türüdür', () => {
  const GEC = 'Şimdi sonuçlara bakalım.', IDD = 'Giotto yaşamdan çizim tekniğini yeniden başlattı.', SAY = 'Enflasyon 2023 yılında %64 oldu.';
  const k = [kay('https://ornek.org/a', ['Rönesans sanatı üzerine genel bir değerlendirme metni.'])];
  let F = kur({ deck: uyar(deste([GEC, 'Öteki madde burada durur.'], k), [GEC], 'Kaynakta bu ifade yok.') });
  assert.deepEqual(bulgular(F).filter((x) => /UNVERIFIED_NUMBERS|SOURCE_MATCH_UNCERTAIN/.test(x.code)).map((x) => x.code), [], 'geçiş cümlesi bulgu üretmez');
  F = kur({ deck: uyar(deste([IDD, 'Öteki madde burada durur.'], k), [IDD], 'Kaynak bunun tersini söylüyor.') });
  const b1 = bulgular(F, 'UNVERIFIED_NUMBERS'); assert.equal(b1.length, 1, JSON.stringify(bulgular(F).map((x) => x.code))); assert.equal(b1[0].tur, 'ifade', 'sayısız iddia sayı bulgusu değildir');
  F = kur({ deck: uyar(deste([SAY, 'Öteki madde burada durur.'], k), [SAY]) });
  const b2 = bulgular(F, 'UNVERIFIED_NUMBERS'); assert.equal(b2.length, 1); assert.equal(b2[0].tur, 'sayi');
  /* aile ipucu: "ifade" bulgusu sayı öğüdüyle aynı gruba düşmez (imAnah) ve kendi öğüdünü gösterir (imSat) */
  const imAnah = new Function('imAile', satir(ink, '  var imAnah = function') + ';return imAnah;')(() => null);
  assert.notEqual(imAnah({ code: 'UNVERIFIED_NUMBERS', tur: 'ifade' }), imAnah({ code: 'UNVERIFIED_NUMBERS', tur: 'sayi' }));
  const sat = cut(ink, '    var imSat = function (g) {', '\n    };'); assert.match(sat, /\/:ifade\$\/\.test\(g\.k\) && typeof UY_IFADE_ONERI !== 'undefined' \? UY_IFADE_ONERI\[0\] : qaOneri\(g\.x\[0\]\.code\)/, 'ifade grubunun öğüdü UY_IFADE_ONERI');
  assert.ok(F0.UY_IFADE_ONERI[0] && !/Sarı sayı/.test(F0.UY_IFADE_ONERI[0]), 'ifade öğüdü sayı öğüdü değil: ' + F0.UY_IFADE_ONERI[0]);
});
test('A01-K ayna: UY_NA_* düzenli ifadeleri ve uyOlguDegil/uyTur kararı istemci = sunucu (biri değişirse öteki de)', () => {
  const AD = ['UY_NA_ETIKET', 'UY_NA_GORUS', 'UY_NA_YOL_TR', 'UY_NA_BU_TR', 'UY_NA_YOL_EN', 'UY_NA_BU_EN', 'UY_NA_TUMCE', 'UY_NA_DEGER', 'UY_NA_NICEL', 'UY_NA_SORU_EK', 'UY_NA_SORU_IDDIA', 'UY_NA_ON', 'UY_NA_YAN', 'UY_NA_YUKLEM', 'UY_NA_SORU_BOS', 'UY_NA_ACIK'];      /* #93 denetim-2: yüklem işareti de ayna; #93 kalan (R1-04): yeni söz sorusu ifadesi UY_NA_SORU_IDDIA da istemci = sunucu birebir sınanır (tests/sunum-93-olgu.js); #93 kalan-2 (RB-03): içeriksiz söz sorusu UY_NA_SORU_BOS ve cümle sonu açık uçlu öbek UY_NA_ACIK da */
  AD.forEach((n) => { const c = satir(ink, '  var ' + n + ' = ').replace(/^\s*var /, '').replace(/;\s*(\/\*.*)?$/, ''), s = satir(SRV_K, 'const ' + n + ' = ').replace(/^const /, '').replace(/;\s*(\/\*.*)?$/, ''); assert.equal(c, s, n + ' istemci ≠ sunucu'); });
  const UYS = SRV_K.split('\n').filter((l) => /^const (?:UY_[A-Z_]+|uy[A-Za-z]+) = /.test(l)).map((l) => l.match(/^const (\w+)/)[1]);
  const S = loadFromSource(SRV_PATH, UYS);
  NA_EVET.concat(NA_HAYIR).forEach((t) => { assert.equal(S.uyOlguDegil(t), F0.uyOlguDegil(t), 'uyOlguDegil ayrıştı: ' + t);
    ['kaynakta geçmiyor', 'Kaynak bunun tersini söylüyor.', 'tanım kaynakta yok'].forEach((y) => assert.equal(S.uyTur(t, y), F0.uyTur(t, y), 'uyTur ayrıştı: ' + t + ' | ' + y)); });
});
/* #94-R1 RA-07: soru kılığında olgu iddiası ("So, did you know that coffee causes cancer?", "Have you heard that …") iddia kalır; yalın soru, geçiş ve yol haritası
   olgu değildir. Önek (so/and/peki/şimdi…) ve "have you heard" kolu istemci = sunucu (UY_NA_SORU_IDDIA ayna listesinde). */
const RA07_IDDIA = ['So, did you know that coffee causes cancer?', 'Have you heard that sugar causes diabetes?', 'And did you know that vaccines cause autism?', 'Have you ever heard that the drug cures cancer?'];
const RA07_DEGIL = ['So, did you know?', 'Have you heard of this?', 'Did you know that?', 'Peki, kahve kansere yol açar mı?', 'Next, we will turn to the results.', 'Şimdi sonuçlara bakalım.', 'Gündem'];
const RA07_ON = '(?:(?:so|and|but|well|now|okay|ok|then|peki|acaba|evet|şimdi)[,\\s]+)?';
test('R1-RA07 soru kılığındaki olgu iddiası iddia kalır (istemci = sunucu); yalın soru/geçiş/gündem olgu değil; mutasyon: önek kalkarsa "So, did you know that …" olgu dışı sayılır', () => {
  RA07_IDDIA.forEach((t) => { assert.equal(F0.uyOlguDegil(t), false, 'iddia kalmalı: ' + t); assert.equal(F0.idOlguDegil(t), false, '#50: ' + t); });
  RA07_DEGIL.forEach((t) => assert.equal(F0.uyOlguDegil(t), true, 'olgu değil: ' + t));
  const UYS = SRV_K.split('\n').filter((l) => /^const (?:UY_[A-Z_]+|uy[A-Za-z]+) = /.test(l)).map((l) => l.match(/^const (\w+)/)[1]), S = loadFromSource(SRV_PATH, UYS);
  RA07_IDDIA.concat(RA07_DEGIL).forEach((t) => assert.equal(S.uyOlguDegil(t), F0.uyOlguDegil(t), 'istemci ≠ sunucu: ' + t));
  assert.equal(QA.split(RA07_ON).length, 2, 'önek istemcide tek yerde'); assert.equal(SRV_K.split(RA07_ON).length, 2, 'önek sunucuda tek yerde');
  const M = kur({ fab: fabKur({ qa: QA.split(RA07_ON).join('') }) }); assert.equal(M.uyOlguDegil(RA07_IDDIA[0]), true, 'mutasyon: iddia olgu dışı sayılır (test ısırıyor)');
});
test('A01c altı anlamsal durum mevcut sözleşmenin tek eşlemesidir (idSemantikK): yeni kayıt/durum dizgesi yok; bayat ya da güncel olmayan kayıt NOT_CHECKED', () => {
  const E = [[null, 'NOT_CHECKED'], [{ durum: 'supported' }, 'SUPPORTED'], [{ durum: 'partially_supported', kod: 'yer' }, 'PARTIALLY_SUPPORTED'], [{ durum: 'contradicted' }, 'CONTRADICTED'], [{ durum: 'unsupported' }, 'INSUFFICIENT_EVIDENCE'],
    [{ durum: 'unverified', kod: 'kanit_yok' }, 'INSUFFICIENT_EVIDENCE'], [{ durum: 'unverified', kod: 'model_belirsiz' }, 'INSUFFICIENT_EVIDENCE'], [{ durum: 'unverified', kod: 'kullanici_verisi' }, 'NOT_APPLICABLE'],
    [{ durum: 'unverified', kod: 'butce', hata: 'butce' }, 'NOT_CHECKED'], [{ durum: 'unverified', kod: 'bekci' }, 'NOT_CHECKED'], [{ durum: 'supported', hata: 'hata' }, 'NOT_CHECKED']];
  E.forEach(([k, b]) => assert.equal(F0.idSemantikK(k), b, JSON.stringify(k)));
  assert.equal(F0.idSemantik(null, {}, {}), 'NOT_CHECKED'); assert.equal(F0.idSemantik({ bayat: 1, kontrol: { durum: 'supported' } }, {}, {}), 'NOT_CHECKED', 'bayat kayıt destekli sayılmaz');
  const blok = cut(ink, '  var idSemantikK = function', '  var idSatirDestek = function'); ['SUPPORTED', 'PARTIALLY_SUPPORTED', 'CONTRADICTED', 'INSUFFICIENT_EVIDENCE', 'NOT_APPLICABLE', 'NOT_CHECKED'].forEach((s) => assert.ok(blok.includes("'" + s + "'"), s));
  /* v3.1: model SÖZLEŞMESİ sabitleri (HB_KARAR: modelin döndürdüğü karar adları) kendi hibrit blokta tanımlıdır; öğretilen kural aynı: bu adlar desteye/kayda YAZILMAZ (birleştirme durumu mevcut
     'partially_supported' sözlüğüne çevirir). Hibrit bloğu çıkarınca kural AYNEN sürer; blokta adların yalnız HB_KARAR tanımında ve karşılaştırmada geçtiği, durum alanına yazılmadığı sınanır. */
  const hbBlok = ink.slice(ink.indexOf('v3.1 HİBRİT ANLAM DOĞRULAMA — İSTEMCİ'), ink.indexOf('/* ---------- ACADEMIC INTEGRITY son'));
  assert.ok(hbBlok.length > 3000, 'hibrit blok bulundu');
  assert.doesNotMatch(ink.replace(blok, '').replace(hbBlok, ''), /'(?:INSUFFICIENT_EVIDENCE|PARTIALLY_SUPPORTED|NOT_CHECKED)'/, 'anlamsal durum adları yalnız eşleme işlevinde; desteye/kayda yazılmaz');
  assert.doesNotMatch(hbBlok, /durum\s*[:=]\s*'(?:SUPPORTED|PARTIALLY_SUPPORTED|CONTRADICTED|INSUFFICIENT_EVIDENCE|UNVERIFIABLE)'/, 'model karar adı hiçbir kayıt durumuna yazılmaz');
});


/* ====================================================================== A02: AYNI SAYI, BAŞKA İDDİA ====================================================================== */
/* #50 bağlamı yer sözlüğüyle (idBaglam'ın "yer" kuralı bvYerler ister; büyük düzenekte dilimlenmez) */
const BVM = satir(ink, '  var bvM = function');
const YER = ['  var BV_YER_GENEL = ', '  var BV_YER_DIS = '].map((a) => satir(ink, a)).join('\n') + '\n' + cut(ink, '  var BV_YER_ES = ', '  var bvK = function') + satir(ink, '  var bvK = function') + '\n' + BVM + '\n' + cut(ink, '  var bvYerler = function (t) {', '  /* #72 (Phase 16): ortak kullanıcı verisi');
const kur50 = (ib) => new Function('arr', 'txt', 'titleOf', 'DECOR', 'kunyeSahibi', 'deck', 'fn', 'dirty', 'gqDil', 'X', 'window', YER + KB + (ib || IB) + ';return { idKarar, idBekci };')(arr, txt, titleOf, { mark: 1 }, kunyeSahibi, { slides: [] }, () => Promise.reject(new Error('ağ yok')), () => {}, () => 'tr', (t) => String(t == null ? '' : t), {});
const C50 = kur50();
const sec = (ps) => ({ parcalar: ps.map((m, i) => ({ sid: 'w' + i, pid: 'p' + i, metin: m })), tam: true });
const bekci = (C, m, ps) => { const q = sec(ps); return C.idBekci(m, q, { karar: 'supported', kanit: q.parcalar.map((p) => ({ sid: p.sid, pid: p.pid, iliski: 'supports' })) }).durum; };
const TR27 = 'Türkiye’de güneş kurulu gücü 27 GW oldu.', DE27 = 'Almanya’da güneş kurulu gücü 27 GW oldu.', TR27K = 'Türkiye’de güneş kurulu gücü 2024 sonunda 27 GW oldu.';
test('A02a modelin "destekliyor" kararı değerin parçada bulunmasıyla kabul edilmez: aynı değer başka yer için geçiyorsa bekçi reddeder; aynı bağlamda kabul eder', () => {
  assert.equal(C50.idKarar(TR27, sec([DE27])).kod, 'yer', 'yerel karar bağlam farkını görüyor');
  assert.equal(bekci(C50, TR27, [DE27]), 'unverified', 'başka ülkenin aynı değeri destek değil');
  assert.equal(bekci(C50, TR27, [TR27K]), 'supported', 'karşı örnek: aynı bağlam destek');
  assert.equal(bekci(C50, 'PPV is 77% in SARS-CoV-2 city screening.', ['In the trial, 77% of participants completed follow-up.']), 'unverified', 'canlı örnek: sayıyı başka iddia için taşıyan parça');
});
test('A02a-M mutasyon: bekçideki bağlam koşulu kaldırılırsa başka ülkenin değeri "destekli" çıkar (A02a yakalar)', () => {
  const m = degis(IB, [["(olc.length < 2 ? !(olc.length && ID_BAGLAM_KOD[idKarar(metin, { parcalar: [p] }).kod]) : idKarar(metin, { parcalar: [p] }).durum === 'supported')", "(olc.length < 2 || idKarar(metin, { parcalar: [p] }).durum === 'supported')"]]);
  assert.equal(bekci(kur50(m), TR27, [DE27]), 'supported', 'eski davranış');
});
const PPV = 'PPV is 77% in SARS-CoV-2 city screening [2]', PPV_DOGRU = 'PPV is 77% in SARS-CoV-2 city screening programmes.', PPV_BASKA = 'In the trial, 77% of participants completed follow-up.';
const PPV_CANLI = 'In a city population screened for SARS-CoV-2 with a test of 95% overall accuracy, the positive predictive value is 77%.';
const ppvDeste = (p1, p3) => { const ks = [kay('https://a.org/1', [p1]), kay('https://b.org/2', ['Sensitivity and specificity describe test accuracy.'])]; if (p3) ks.push(kay('https://c.org/3', [p3]));
  return uyar(deste(['Screening accuracy depends on prevalence.', PPV], ks, { lang: 'en' }), [PPV], 'The value is not stated in the cited passage.'); };
const secenek = (F) => { const T = F.onHedef(bulgular(F, 'UNVERIFIED_NUMBERS')[0], F.deck); return { T, P: F.onYerel(T, F.deck) }; };
test('A02b / A07 mevcut kaynak: sayı başka bir iddia için geçen kaynağa atıf ÖNERİLMEZ; aynı iddiayı veren tek kaynak onaysız atıf adayıdır, iki aday ya da kısmi örtüşme onay ister', () => {
  let F = kur({ deck: ppvDeste(PPV_BASKA) }); assert.equal(F.onMevcutKanit(F.deck, PPV, F.kyKayit(F.deck)), null, 'çıplak sayı eşleşmesi kanıt değil');
  assert.ok(!secenek(F).P.some((p) => p.secenek === 'atifdz'), 'atıf önerisi yok');
  F = kur({ deck: ppvDeste(PPV_DOGRU) }); let mk = F.onMevcutKanit(F.deck, PPV, F.kyKayit(F.deck)); assert.ok(mk && mk.no === '[1]' && mk.adet === 1 && mk.tek === true, JSON.stringify(mk));
  const a = secenek(F).P.filter((p) => p.secenek === 'atifdz')[0]; assert.ok(a && a.tekKaynak === 1, 'tek ve tam örtüşen kaynak: onaysız aday'); assert.equal(a.hedefler[0].replacement_text.split('\n')[1], PPV + ' [1]', 'atıf eklenir, metin aynı');
  F = kur({ deck: ppvDeste(PPV_DOGRU, 'PPV is 77% in SARS-CoV-2 city screening, a review notes.') }); mk = F.onMevcutKanit(F.deck, PPV, F.kyKayit(F.deck)); assert.ok(mk && mk.adet === 2 && mk.tek === true, 'iki TAM aday: ' + JSON.stringify(mk));      /* #95-R1 §5 (bilinçli sözleşme değişikliği): iki kaynak da satırı tam destekliyorsa onay gerekmez */
  assert.equal(secenek(F).P.filter((p) => p.secenek === 'atifdz')[0].tekKaynak, 1, 'iki tam aday onaysız');
  /* kısmi örtüşme (#88-T düzeneği): "kişidir" kökü parçada yok → destek var ama tam değil → onay */
  const N = 'Türkiye nüfusu 2023 yılında 85,3 milyon kişidir [2]'; const d = uyar(deste(['Göç hareketleri bölgeler arasında farklılaşıyor.', N], [kay('https://www.tuik.gov.tr/a', ['Türkiye nüfusu 2023 yılında 85,3 milyon kişi oldu.']), kay('https://www.haber.com/b', ['Göç hareketleri bölgeler arasında farklılaşıyor.'])]), [N]);
  F = kur({ deck: d }); mk = F.onMevcutKanit(F.deck, N, F.kyKayit(F.deck)); assert.ok(mk && mk.adet === 1 && mk.tek === false, 'kısmi örtüşme otomatik değil: ' + JSON.stringify(mk));
  /* zaten atıf yapılmış kaynak "[2, 4]" içinde de tanınır: yeniden önerilmez */
  F = kur({ deck: ppvDeste(PPV_DOGRU) }); assert.equal(F.onMevcutKanit(F.deck, 'PPV is 77% in SARS-CoV-2 city screening [1, 2]', F.kyKayit(F.deck)), null, 'çoklu atıfta zaten var');
  /* dürüst sınır: canlı parçada iki yüzde var (%95 doğruluk, %77 PPV); yerel karar tek cümlede iki ölçüyü ayıramaz → otomatik atıf YOK (yanlış bağ kurmaktansa bulgu kalır) */
  F = kur({ deck: ppvDeste(PPV_CANLI) }); assert.equal(F.onMevcutKanit(F.deck, PPV, F.kyKayit(F.deck)), null, 'belirsiz parça kanıt sayılmaz');
});
const CM = (ekle) => ({ id: 'CITATION_MISMATCH@2', code: 'CITATION_MISMATCH', severity: 'warning', slideIndex: 1, els: ['u1'], why: [], sources: ['content'], fix: { sat: PPV, cik: ['2'], ekle } });
test('A07 yanlış atıf → doğru mevcut kaynak: atıf çıplak sayı eşleşmesiyle TAŞINMAZ; satırı destekleyen tek kaynağa onaysız, iki kaynağa onayla taşınır; taşınınca satırın uyarısı kalkar', () => {
  let F = kur({ deck: ppvDeste(PPV_BASKA) }); assert.equal(F.imAtifDuz(F.deck, CM(['1'])), null, 'sayı [1] parçasında geçiyor ama başka iddia: iş yok (bulgu elle kalır)');
  F = kur({ deck: ppvDeste(PPV_DOGRU) }); let is = F.imAtifDuz(F.deck, CM(['1'])); assert.ok(is && is.tur === 'atifduz' && is.onay === 0, JSON.stringify(is)); assert.deepEqual(is.fx.ekle, ['1']);
  const e = F.deck.slides[1].els[1], t0 = e.text; e.text = F.imAtifDuzMetin(e.text, is.fx); assert.equal(e.text.split('\n')[1], 'PPV is 77% in SARS-CoV-2 city screening [1]'); F.imAtifSonra(F.deck, e, t0, is.fx);
  assert.equal(e.warn, null, 'destekleyen kaynağa atıflı satırın uyarısı kalkar'); assert.deepEqual(bulgular(F, 'UNVERIFIED_NUMBERS'), []);
  assert.deepEqual(sayilar(e.text), sayilar(t0), 'sayı eklenmedi/değişmedi');
  F = kur({ deck: ppvDeste(PPV_DOGRU, 'PPV is 77% in SARS-CoV-2 city screening, a review notes.') }); is = F.imAtifDuz(F.deck, CM(['1', '3'])); assert.ok(is && is.onay === 0, '#95-R1 §5: iki tam aday onaysız'); assert.deepEqual(is.fx.ekle, ['1', '3']);
  F = kur({ deck: ppvDeste(PPV_BASKA, PPV_DOGRU) }); is = F.imAtifDuz(F.deck, CM(['1', '3'])); assert.ok(is && is.onay === 0, JSON.stringify(is)); assert.deepEqual(is.fx.ekle, ['3'], 'yalnız destekleyen kaynak hedef olur');
  /* desteklemeyen hedefe taşınmış satır (yalnız elle kurulabilir) uyarısını YENİ metinle taşır, düşürmez */
  F = kur({ deck: ppvDeste(PPV_BASKA) }); const e2 = F.deck.slides[1].els[1], t2 = e2.text, fx = { sat: PPV, cik: ['2'], ekle: ['1'] }; e2.text = F.imAtifDuzMetin(e2.text, fx); F.imAtifSonra(F.deck, e2, t2, fx);
  assert.deepEqual(e2.warn, ['PPV is 77% in SARS-CoV-2 city screening [1]'], 'uyarı yeni satırda'); assert.equal(bulgular(F, 'UNVERIFIED_NUMBERS').length, 1);
});
test('A07-M mutasyon: destek koşulu kaldırılırsa atıf çıplak sayı eşleşmesiyle taşınır (A07 yakalar)', () => {
  const m = ink.replace("var tm = [], ok = arr(fx.ekle).filter(function (n) { var sid = sidOf(n), kd = sid && m ? onKaynakDestek(m, sid, reg) : null; if (kd && kd.tam) { tam++; tm.push(n); } return !!kd; });", () => 'var tm = [], ok = arr(fx.ekle).slice();'); assert.notEqual(m, ink, 'mutasyon uygulanmadı');
  const atf = cut(m, '  var yaNums = function', '  var yaAtiflar = function') + cut(m, '  var imAtifDuzMetin = function', '  var imDevamDene = function');
  const fab = new Function(...FAB_ARG, KS + KB + IB + K52 + B53 + QA + BVS + STUB + atf + ';return { imAtifDuz: imAtifDuz, kyKayit: kyKayit, get deck() { return deck; } };');
  const F = kur({ deck: ppvDeste(PPV_BASKA), fab }); assert.ok(F.imAtifDuz(F.deck, CM(['1'])), 'eski davranış: çıplak sayı eşleşmesi iş üretir');
});

/* ====================================================================== A06 / C06 / C09 / A08: KANITSIZ SAYI ====================================================================== */
const OTO = 'Kentte 2023 yılında 412 yeni otobüs hizmete girdi [1]', AG2 = 'Toplu taşıma ağı kent merkezini çevre ilçelere bağlıyor.', OTO_SIZ = 'Kentte 2023 yılında yeni otobüsler hizmete girdi [1]';
const otoDeste = (o) => { o = o || {}; const ks = [kay('https://a.org/1', ['Belediye toplu taşıma filosunu yeniliyor ve yeni otobüsler hizmete giriyor.']), kay('https://b.org/2', [o.ikinci || 'Metro hattı 2023 yılında 18 kilometre uzadı.'])];
  const d = uyar(deste(o.satirlar || [OTO, AG2], ks, { bag: [1] }), o.warn || [o.satirlar ? o.satirlar[0] : OTO]); if (o.butunluk) d.butunluk = o.butunluk; if (o.vaat) d.slides[1].vaat = o.vaat; return d; };
const cikarSil = (t) => t.replace(' 412 yeni otobüs', ' yeni otobüsler');
const modelKos = async (model, o) => { const F = hazir(otoDeste(o), model); const T = F.onHedef(bulgular(F, 'UNVERIFIED_NUMBERS')[0], F.deck); const r = await F.onModel(T, F.deck); return { F, T, r }; };
test('A06a mevcut kaynak destekliyorsa: atıf eklenir (sayı, adres, yeni kaynak yok), yeniden denetimde uyarı kalkar; tek geri al', () => {
  const F = kur({ deck: ppvDeste(PPV_DOGRU) }), { T, P } = secenek(F), a = P.filter((p) => p.secenek === 'atifdz')[0], e = F.deck.slides[1].els[1], t0 = e.text, k0 = JSON.stringify(F.deck.kaynaklar);
  assert.equal(F.onDenetle(a, T, F.deck), null); const r = F.onUygula(a, T, F.onOrtam()); assert.ok(r.before, JSON.stringify(r));
  assert.equal(e.text.split('\n')[1], PPV + ' [1]'); assert.deepEqual(sayilar(e.text), sayilar(t0)); assert.ok(!adres(e.text)); assert.equal(JSON.stringify(F.deck.kaynaklar), k0, 'kaynak kaydı değişmedi');
  assert.equal(e.warn, null, 'aynı bağlamda desteklenen satırın uyarısı kalkar'); assert.deepEqual(bulgular(F, 'UNVERIFIED_NUMBERS'), []); assert.equal(F.undoS.length, 1);
  F.undo(); assert.equal(F.deck.slides[1].els[1].text, t0, 'tek geri al');
});
test('A06b / C06 kanıt yoksa: model yalnız istemcinin belirlediği doğrulanmamış sayıyı çıkarabilir (gerçek sunucu doğrulayıcısı); öneri onay işaretlidir; uygulanınca uyarı taşınmaz, kalan ifade DENETLENMEMİŞ iddiadır', async () => {
  const { F, T, r } = await modelKos((g) => yanit(g, 'wording_only', cikarSil));
  assert.deepEqual(F.onSayiCikar(T, F.deck).ham, ['412'], 'çıkarılabilir: yalnız uyarılı satırın yıl dışı, kaynakta olmayan sayısı'); assert.deepEqual(F.fn.g[0].cikar, ['412']);
  assert.deepEqual(JSON.parse(F.groq.govde[0].messages[1].content).removable_numbers, ['412'], 'modele hangi sayının çıkarılabileceği söylenir'); assert.equal(F.groq.n, 1, 'tek model isteği');
  assert.equal(r.durum, 'tamam', JSON.stringify(r)); assert.deepEqual(r.P.sayiCikan, ['412'], 'öneri "sayı çıkarır" diye işaretlenir (toplu akışta onay ister)');
  const e = F.deck.slides[1].els[1], u = F.onUygula(r.P, T, F.onOrtam()); assert.ok(u.before, JSON.stringify(u));
  assert.equal(e.text, OTO_SIZ + '\n' + AG2); assert.equal(e.warn, null, 'eski uyarı yeni satıra taşınmaz'); assert.deepEqual(bulgular(F, 'UNVERIFIED_NUMBERS'), []);
  const reg = F.kyKayit(F.deck), yeni = arr(e.iddia).filter((q) => !q.bayat && q.h === F.kyHash(F.kyNorm(OTO_SIZ)))[0]; assert.ok(yeni, 'kalan ifade yeni iddia kaydı');
  assert.equal(yeni.durum, 'unverified'); assert.ok(!yeni.kontrol, 'kontrol taşınmaz'); assert.equal(F.idSemantik(yeni, reg, F.deck), 'NOT_CHECKED', 'doğrulanmış gösterilmez');
  assert.equal(F.idSatirDestek(e, OTO_SIZ, reg, F.deck), false);
  assert.match(cut(ink, '  var imModel = function', '  /* uygulama: tek undo'), /if \(Q\.secimGerek \|\| Q\.sayiCikan\) m\.onay = 1;/, 'toplu akışta sayı çıkaran öneri onaysız uygulanmaz');
});
test('C06 çıkarılamayan sayılar: kullanıcının verdiği değer, kullanıcının istediği sayı (vaat), herhangi bir kaynak parçasında geçen değer ve yıl; uyarısız satırın sayısı', async () => {
  for (const o of [{ butunluk: { seri: [{ ad: 'Otobüs', birim: 'adet', d: [380, 412] }], deger: [], donem: [] } }, { vaat: { istenen: 412 } }]) {
    const { F, T, r } = await modelKos((g) => yanit(g, 'wording_only', cikarSil), o); assert.equal(F.onSayiCikar(T, F.deck), null, JSON.stringify(o)); assert.equal(F.fn.g[0].cikar, undefined, 'istekte cikar yok');
    assert.notEqual(r.durum, 'tamam', 'sayıyı çıkaran öneri reddedilir: ' + JSON.stringify(o)); }
  /* ALE P0-02 (bilinçli sözleşme değişikliği, 18.12.2026): öğrencinin istekte VERDİĞİ değeri (butunluk.deger) taşıyan satır "doğrulanmamış sayı" bulgusu ALMAZ (sayı kaynak iddiası
     değil; sunucu da kullanıcı sayısına uyarı yazmaz). Çıkarılamazlık sözleşmesi aynı: aynı hedef elle kurulunca sayı yine çıkarılamaz ve çıkaran öneri reddedilir. */
  { const oD = { butunluk: { seri: [], deger: [412], donem: [] } }, F = hazir(otoDeste(oD), (g) => yanit(g, 'wording_only', cikarSil));
    assert.deepEqual(bulgular(F, 'UNVERIFIED_NUMBERS'), [], 'öğrencinin verdiği değerin satırı doğrulanmamış sayı bulgusu almaz');
    const B0 = bulgular(hazir(otoDeste({})), 'UNVERIFIED_NUMBERS')[0]; assert.ok(B0, 'aynı satır, değer öğrencinin değilken bulgu verir');
    const T = F.onHedef(B0, F.deck); assert.equal(F.onSayiCikar(T, F.deck), null, JSON.stringify(oD)); const r = await F.onModel(T, F.deck); assert.equal(F.fn.g[0].cikar, undefined, 'istekte cikar yok');
    assert.notEqual(r.durum, 'tamam', 'sayıyı çıkaran öneri reddedilir: ' + JSON.stringify(oD)); }
  const M18 = 'Metro hattı 2023 yılında 18 kilometre uzadı [1]'; let x = await modelKos((g) => yanit(g, 'wording_only', (t) => t.replace('18 kilometre', 'birkaç kilometre')), { satirlar: [M18, AG2] });
  assert.equal(x.F.onSayiCikar(x.T, x.F.deck), null, 'değer bir kaynak parçasında geçiyor: çıkarılmaz (yanlış atıf olabilir, kanıtsız değil)'); assert.notEqual(x.r.durum, 'tamam');
  x = await modelKos((g) => yanit(g, 'wording_only', (t) => t.replace('2023 yılında 412 yeni otobüs', 'yeni otobüsler'))); assert.notEqual(x.r.durum, 'tamam', 'yıl çıkarılabilir sayı değil');
  const IKI = 'Hat uzunluğu 96 kilometreye ulaştı.'; x = await modelKos((g) => yanit(g, 'wording_only', (t) => cikarSil(t).replace('96 kilometreye', 'onlarca kilometreye')), { satirlar: [OTO, IKI], warn: [OTO] });
  assert.deepEqual(x.F.onSayiCikar(x.T, x.F.deck).ham, ['412'], 'uyarısız satırın sayısı listede yok'); /* #95-R1 §4 (bilinçli sözleşme değişikliği): hedefli istek — uyarısız satır modele HİÇ gitmez; model onu değiştiremez, birleşen öğede birebir kalır */
  assert.equal(x.F.fn.g[0].hedefler[0].metin, OTO, 'modele yalnız hedef satır gider'); assert.equal(x.r.durum, 'tamam', JSON.stringify(x.r)); assert.equal(x.r.P.hedefler[0].replacement_text, OTO_SIZ + '\n' + IKI, 'uyarısız satır (96 km) birebir kaldı');
  /* #95 D (O-R04): aynı çıplak değer atıf yapılmayan, KONUSU BAŞKA bir parçada geçiyor → kanıt sayılmaz, sayı çıkarılabilir kalır */
  x = await modelKos((g) => yanit(g, 'wording_only', cikarSil), { ikinci: 'Şehir stadyumu 412 kişilik yeni tribünü sezon açılışında kullanıma açtı.' });
  assert.deepEqual(x.F.onSayiCikar(x.T, x.F.deck).ham, ['412'], 'ilgisiz parçadaki çıplak 412 kanıt değil'); assert.equal(x.r.durum, 'tamam', JSON.stringify(x.r));
  /* #95-R1 §4: konu örtüşmesi değerin cümlesinde ölçülür; parçanın başka cümlesi satırın konusunu taşısa da başka ölçünün sayısı korunmaz */
  x = await modelKos((g) => yanit(g, 'wording_only', cikarSil), { ikinci: 'Kentte yeni otobüs hatları 2023 yılında hizmete girdi. Şehir stadyumu 412 kişilik yeni tribünü açtı.' });
  assert.deepEqual(x.F.onSayiCikar(x.T, x.F.deck).ham, ['412'], 'aynı parçadaki başka ölçü (tribün) korunmaz');
  /* aynı konu, başka dönem: 2019 değeri 2023 iddiasının kanıtı değil */
  x = await modelKos((g) => yanit(g, 'wording_only', cikarSil), { ikinci: 'Kentte 2019 yılında 412 yeni otobüs hizmete girdi.' });
  assert.deepEqual(x.F.onSayiCikar(x.T, x.F.deck).ham, ['412'], 'başka yılın değeri korunmaz');
  /* karşı örnek (#93 C06 sözleşmesi): aynı konu, aynı yıl → korunur */
  x = await modelKos((g) => yanit(g, 'wording_only', cikarSil), { ikinci: 'Kentte 2023 yılında 412 yeni otobüs hizmete girdi.' });
  assert.equal(x.F.onSayiCikar(x.T, x.F.deck), null, 'aynı konu ve yıl: yanlış atıf olabilir, kanıtsız değil');
});
test('R1-H1 (#95-R1 §4) hedefli onarım: üç maddeli öğede ortadaki uyarılı satır; istekte yalnız o satır + onun karması; yanıt öğeye birleşir, iki komşu birebir; model eski usulle bütün öğeyi döndürürse satırlar ÇİFTLENMEZ ve bekçi tam metni sınar', async () => {
  let x = await modelKos((g) => yanit(g, 'wording_only', cikarSil), { satirlar: [AG2, OTO, 'Hat uzunluğu 96 kilometreye ulaştı.'], warn: [OTO] });
  const h = x.F.fn.g[0].hedefler[0]; assert.equal(h.metin, OTO); assert.equal(h.hash, x.F.kyHash(OTO), 'karma gönderilen metnin (eski sunucu sözleşmesi)');
  assert.equal(x.r.durum, 'tamam', JSON.stringify(x.r)); assert.deepEqual(x.r.P.hedefSatir, [1, 1]); assert.equal(x.r.P.hedefler[0].replacement_text, [AG2, OTO_SIZ, 'Hat uzunluğu 96 kilometreye ulaştı.'].join('\n'));
  assert.equal(x.r.P.hedefler[0].expected_text_hash, x.F.kyHash(x.F.deck.slides[1].els[1].text), 'tazelik öğenin tamamıyla');
  const tum = [AG2, OTO_SIZ, 'Hat uzunluğu 96 kilometreye ulaştı.'].join('\n');
  x = await modelKos((g) => yanit(g, 'wording_only', () => tum), { satirlar: [AG2, OTO, 'Hat uzunluğu 96 kilometreye ulaştı.'], warn: [OTO] });
  if (x.r.P) assert.equal(x.r.P.hedefler[0].replacement_text, tum, 'bütün öğe döndüyse birleştirilmez (çift satır yok)'); else assert.notEqual(x.r.durum, 'tamam');
});
const BOZUK = [['temkin etiketi', (t) => t.replace(' [1]', ' (kaynaklarla doğrulanmadı) [1]'), 'etkisiz', 'etkisiz'], ['yaklaşık', (t) => t.replace('412', 'yaklaşık 412'), 'etkisiz', 'etkisiz'], ['sayı değişti', (t) => t.replace('412', '400'), 'sayi', 'sayi'],
  ['yıl da silindi', (t) => t.replace('2023 yılında 412 yeni otobüs', 'yeni otobüsler'), 'sayi', 'sayi'], ['başka satır değişti', (t) => cikarSil(t).replace('çevre ilçelere', 'ilçelere'), null, 'sayi'],
  ['yeni atıf', (t) => cikarSil(t).replace('[1]', '[1] [2]'), 'atif', 'atif'], ['yeni adres', (t) => cikarSil(t).replace(' [1]', ' (https://ornek.org) [1]'), 'adres', 'url'], ['yeni sayı', (t) => cikarSil(t).replace('yeni otobüsler', '35 yeni hat ve otobüsler'), 'sayi', 'sayi']];
test('C09 / A08 güvenlik denetiminden geçmeyen öneri UYGULANMAZ: temkin etiketi, "yaklaşık", değişen/eklenen sayı, listede olmayan sayının silinmesi, başka satır, yeni atıf, yeni adres (sunucu onDogrula + istemci onDenetle; deste birebir aynı)', async () => {
  const iyi = await modelKos((g) => yanit(g, 'wording_only', cikarSil)); assert.equal(iyi.r.durum, 'tamam');
  for (const [ad, yap, srvKod, istKod] of BOZUK) {
    const { F, T, r } = await modelKos((g) => yanit(g, 'wording_only', yap)), once = JSON.stringify(F.deck);
    if (ad === 'başka satır değişti') {      /* #95-R1 §4: komşu satır modele gitmez → model değiştiremez; öneri yalnız hedef satırı değiştirir (komşu birebir) */
      assert.equal(r.durum, 'tamam', JSON.stringify(r)); assert.deepEqual(r.P.hedefSatir, [0, 0]); assert.equal(r.P.hedefler[0].replacement_text, OTO_SIZ + '\n' + AG2);
      assert.equal(F.fn.g[0].hedefler[0].metin, OTO, 'gönderilen metin yalnız hedef satır'); assert.ok(!JSON.stringify(F.fn.g[0]).includes('çevre ilçelere'), 'komşu satır istekte yok');
    } else { assert.notEqual(r.durum, 'tamam', ad + ': ' + JSON.stringify(r)); assert.ok(!r.P, ad); }
    const tm = F.S.onIstekTemizle(F.fn.g[0]), g = JSON.parse(F.groq.govde[0].messages[1].content), sv = F.S.onDogrula(tm, yanit(g, 'wording_only', yap));
    if (srvKod) assert.equal(sv.hata, srvKod, ad + ' (sunucu): ' + JSON.stringify(sv)); else assert.ok(sv.oneri, ad + ': sunucu satır eşlemesini bilmez, istemci yakalar');
    const P2 = Object.assign({}, iyi.r.P, { hedefler: [Object.assign({}, iyi.r.P.hedefler[0], { replacement_text: yap(F.deck.slides[1].els[1].text) })] }); delete P2.sayiCikan;
    assert.equal(F.onDenetle(P2, T, F.deck), istKod, ad + ' (istemci)'); assert.deepEqual(F.onUygula(P2, T, F.onOrtam()), { hata: 'gecersiz', neden: istKod }, ad);
    assert.equal(JSON.stringify(F.deck), once, ad + ': deste değişmedi'); assert.equal(F.undoS.length, 0);
  }
  const Fz = kur(); Fz.onarSozluk(); const EN = Fz.W.AX_EN.t;
  [F0.ON_RED_TR.etkisiz, 'Kaynak parçalarında bulunamayan sayı metinden çıkarılır:', 'Kalan ifade doğrulanmış sayılmaz; denetlenmemiş bir iddia olarak kalır.'].forEach((t) => { assert.ok(t && ink.includes(t), 'TR metin kodda: ' + t); assert.ok(EN[t] && EN[t] !== t, 'EN karşılığı yok: ' + t); });
});
test('A06c hiçbir yol yoksa bulgu kalır: model "kanıt yetersiz" derse deste değişmez, uyarı ve bulgu durur; yerel seçenekler de kaynak, sayı, adres ya da atıf EKLEMEZ (A08)', async () => {
  const { F, T, r } = await modelKos((g) => yanit(g, 'insufficient_evidence')), once = JSON.stringify(F.deck);
  assert.equal(r.durum, 'tamam'); assert.equal(r.P.tur, 'insufficient_evidence'); assert.deepEqual(F.onUygula(r.P, T, F.onOrtam()), { hata: 'uygun' }); assert.equal(JSON.stringify(F.deck), once);
  assert.equal(bulgular(F, 'UNVERIFIED_NUMBERS').length, 1, 'bulgu kalır'); assert.equal(F.onMevcutKanit(F.deck, OTO, F.kyKayit(F.deck)), null);
  const e = F.deck.slides[1].els[1], P = F.onYerel(T, F.deck); assert.ok(P.length && !P.some((p) => p.secenek === 'atifdz'), 'atıf önerisi yok: ' + P.map((p) => p.secenek));
  P.forEach((p) => { const y = p.hedefler && p.hedefler[0] && p.hedefler[0].replacement_text; if (y == null) return;
    assert.ok(sayilar(y).every((n) => sayilar(e.text).includes(n)), p.secenek + ': yeni sayı yok'); assert.ok(F.onAtiflar(y).every((a) => F.onAtiflar(e.text).includes(a)), p.secenek + ': yeni atıf yok'); assert.ok(!adres(y), p.secenek + ': adres yok'); });
  assert.equal(JSON.stringify(F.deck.kaynaklar), JSON.stringify(otoDeste().kaynaklar), 'kaynak kaydına ekleme yok');
});
test('A08-M mutasyon: "destekleniyor" koşulu kaldırılırsa kanıtsız satıra atıf önerilir (A06c/A02b yakalar)', () => {
  const b = degis(B53, [["var kr = idKarar(m, { parcalar: P }); if (kr.durum !== 'supported') { var da = onDilAsiri(m, P); return da ? { kanit: da, tam: false, dil: 1 } : null; }", 'var kr = { kullanilan: P };']]);
  const F = kur({ deck: ppvDeste(PPV_BASKA), fab: fabKur({ b53: b }) }); assert.ok(secenek(F).P.some((p) => p.secenek === 'atifdz'), 'eski/bozuk davranış: çıplak sayı atıf önerir');
});

/* ====================================================================== K3: UYARI × KANIT KONTROLÜ ====================================================================== */
const kontrolYaz = (F, satirMetni, durum) => { const e = F.deck.slides[1].els[1], reg = F.kyKayit(F.deck), r = arr(e.iddia).filter((q) => q.h === F.kyHash(F.kyNorm(satirMetni)))[0]; assert.ok(r, 'iddia kaydı yok');
  r.kontrol = F.idKayit(r, F.idParcaSec(r, reg), { durum }, 'yerel', ''); return r; };
test('K3 uyarılı satırın GÜNCEL kanıt kontrolü "destekleniyor" ise sayı bulgusu üretilmez; doğrulanmadı/bayat sonuç bulguyu kaldırmaz; denetim desteye yazmaz', () => {
  const N = 'Türkiye nüfusu 2023 yılında 85,3 milyon kişi oldu [1]', mkD = () => uyar(deste([N, 'Göç hareketleri bölgeler arasında farklılaşıyor.'], [kay('https://www.tuik.gov.tr/a', ['Türkiye nüfusu 2023 yılında 85,3 milyon kişi oldu.'])], { bag: [1] }), [N]);
  let F = kur({ deck: mkD() }); assert.equal(bulgular(F, 'UNVERIFIED_NUMBERS').length, 1, 'kontrol yokken bulgu var');
  kontrolYaz(F, N, 'supported'); const once = JSON.stringify(F.deck); assert.deepEqual(bulgular(F, 'UNVERIFIED_NUMBERS'), [], 'destekli satır uyarı bulgusu vermez'); assert.equal(JSON.stringify(F.deck), once, 'denetim desteyi değiştirmez (e.warn yerinde)');
  assert.deepEqual(F.deck.slides[1].els[1].warn, [N]);
  F = kur({ deck: mkD() }); kontrolYaz(F, N, 'unverified'); assert.equal(bulgular(F, 'UNVERIFIED_NUMBERS').length, 1, '"doğrulanmadı" bulguyu kaldırmaz');
  F = kur({ deck: mkD() }); kontrolYaz(F, N, 'partially_supported'); assert.equal(bulgular(F, 'UNVERIFIED_NUMBERS').length, 1, 'kısmi destek yetmez');
  /* metin değişince (başka değer) eski "destekli" sonuç o satır için geçerli değildir */
  F = kur({ deck: mkD() }); kontrolYaz(F, N, 'supported'); const e = F.deck.slides[1].els[1], N2 = N.replace('85,3', '95,3'); e.text = e.text.replace(N, N2); e.warn = [N2]; e.why = { [N2]: 'x' }; F.iddiaTazele(F.deck.slides[1]);
  assert.equal(bulgular(F, 'UNVERIFIED_NUMBERS').length, 1, 'değişen metinde eski sonuç sayılmaz');
  const yk = cut(ink, '  var yayinKarar = function', '    var tb = tk && Array.isArray'); assert.ok(true, yk.length);
  assert.match(cut(ink, '  var yayinKarar = function', '  var yayinIzin'), /celiski\.join\(','\) \+ '~' \+ destek\.join\(','\)/, 'yayın kapısı önbellek anahtarı destek durumunu da taşır');
});
test('K3-M mutasyon: uzlaştırma satırı kaldırılırsa destekli satır yine sayı bulgusu üretir (K3 yakalar)', () => {
  const qa = degis(QA, [["if (ug.length && kkx && typeof idSatirDestek === 'function') ug = ug.filter(function (q) { return !idSatirDestek(e, q.l, kkx.reg, d); });", '']]);
  const N = 'Türkiye nüfusu 2023 yılında 85,3 milyon kişi oldu [1]'; const d = uyar(deste([N, 'Göç hareketleri bölgeler arasında farklılaşıyor.'], [kay('https://www.tuik.gov.tr/a', ['Türkiye nüfusu 2023 yılında 85,3 milyon kişi oldu.'])], { bag: [1] }), [N]);
  const F = kur({ deck: d, fab: fabKur({ qa }) }); kontrolYaz(F, N, 'supported'); assert.equal(bulgular(F, 'UNVERIFIED_NUMBERS').length, 1);
});
test('K7 uyarı devri tek kural (uyDevir): birebir / eşdeğer / uyarılı sayıların hepsi duruyorsa geçer; sayısı çıkarılmış ya da başka ifadeye dönmüş satır uyarıyı DEVRALMAZ', () => {
  const W = 'Kentte 2023 yılında 412 yeni otobüs hizmete girdi [1]';
  [[W, true], ['Kentte 412 yeni otobüs hizmete girdi [1]', true], ['Kentte 2023 yılında 412 yeni otobüs hizmete girdi (kaynaklarla doğrulanmadı) [1]', true], ['Kentte 2023 yılında yeni otobüsler hizmete girdi [1]', false], ['Kentte 2023 yılında 400 yeni otobüs hizmete girdi [1]', false], ['Metro hattı uzadı.', false]]
    .forEach(([l, b]) => assert.equal(F0.uyDevir(W, l), b, l));
  const S = 'Rönesans sanatçıları doğayı ve insan bedenini ayrıntılı gözlemlerle yeniden tasvir etti.';
  assert.equal(F0.uyDevir(S, 'Rönesans sanatçıları doğayı ve insan bedenini yeniden tasvir etti.'), true, 'sayısız satırın kısaltılmışı uyarıyı korur'); assert.equal(F0.uyDevir(S, 'Barok mimarisi görkemli cepheleriyle tanınır.'), false);
  /* edUyariTasi: uyarısız eski satır yeni uyarı kazanmaz (yayılma yok) */
  const e = { text: 'Kentte 412 yeni otobüs hizmete girdi [1]\nKentte 412 yolcu durağı yenilendi.', warn: null, why: null }; F0.edUyariTasi(e, [W], { [W]: 'x' }, W + '\nKentte 412 yolcu durağı yenilendi.');
  assert.deepEqual(e.warn, ['Kentte 412 yeni otobüs hizmete girdi [1]'], 'aynı sayıyı taşıyan UYARISIZ eski satıra uyarı sıçramaz');
});


/* ====================================================================== S: SUNUCU (gerçek istek yolu; Gemini/Groq/Tavily taklit) ====================================================================== */
const zincir = () => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: null, error: null }) : () => q) }); return q; };
const gm = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: metin }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 300, totalTokenCount: 1200 }, modelVersion: 'gemini-taklit' }) });
const hataY = (st) => ({ ok: false, status: st, text: async () => '{}', json: async () => ({}), headers: { get: () => null } });
const istekKos = async (govde, f, kaynak) => { const ENV = { GROQ_API_KEY: 'test-anahtar', TAVILY_API_KEY: 'test-tavily', SUPABASE_SERVICE_ROLE_KEY: 'test-gizli', GEMINI_API_KEY: 'test-gemini' };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  new Function('createClient', 'Deno', 'fetch', kaynak || SRV)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-ok', is_anonymous: false } }, error: null }) }, from: () => zincir(), rpc: () => zincir() }), Deno, f);
  const lg = console.log, w = console.warn, e = console.error; console.log = console.error = console.warn = () => {};
  try { const x = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' }, body: JSON.stringify(govde) })); return { status: x.status, j: await x.json() }; }
  finally { console.log = lg; console.warn = w; console.error = e; } };
/* araştırma yolu: [1] doğruluk tanımları (77 yok), [2] "SARS-CoV-2 şehir taramasında PPV %77". Asetat 1 ve 3 yalnız [1]'e atıflı; ikisi de %77 taşıyor. */
const A_MET = 'Sensitivity is the share of people with the disease who test positive. Specificity is the share of people without the disease who test negative. Predictive values depend on how common the disease is in the tested population. Screening programmes balance missed cases against false alarms. A screening test is judged by how often it is right in practice.';
const B_MET = 'Positive predictive value changes with prevalence in screening. In SARS-CoV-2 city screening the positive predictive value was 77% because prevalence was low. Mass screening needs confirmatory testing to limit false positives. Low prevalence makes false positives more common than true positives.';
const TARAMA = [{ url: 'https://www.cdc.gov/screening/basics', title: 'Screening test accuracy basics', content: A_MET.slice(0, 200), raw_content: A_MET, score: 0.9, published_date: '2025-02-01' },
  { url: 'https://www.nih.gov/screening/predictive-value', title: 'Predictive value in screening', content: B_MET.slice(0, 200), raw_content: B_MET, score: 0.85, published_date: '2025-01-10' }];
const B_PPV = 'The positive predictive value was 77% in SARS-CoV-2 city screening.', B_MAM = 'Mammography finds 77% of early tumours in dense breast tissue.';
const YAZAR = { title: 'Screening test accuracy', cover_image: { q: '', entity: '' }, slides: [
  { title: 'How test accuracy is described', kind: 'list', bullets: ['Sensitivity is the share of people with the disease who test positive.', 'Specificity is the share of people without the disease who test negative.', B_PPV], notes: 'n', src: [1] },
  { title: 'Why prevalence matters', kind: 'list', bullets: ['Positive predictive value changes with prevalence in screening.', 'Mass screening needs confirmatory testing to limit false positives.', 'Low prevalence makes false positives more common than true positives.'], notes: 'n', src: [2] },
  { title: 'Reading a mammography result', kind: 'list', bullets: [B_MAM, 'Screening programmes balance missed cases against false alarms.', 'A screening test is judged by how often it is right in practice.'], notes: 'n', src: [1] }] };
/* taklit denetçi bağlam kuralını uygular: iddia ancak kendisine gönderilen parçada aynı konuyla geçiyorsa "ok"; değer başka iddianınsa "mislabel" + o iddianın cümlesini "fix" diye önerir (canlı model davranışının KANITI DEĞİLDİR) */
const denetci = (p) => (/SARS-CoV-2/.test(p.claim) && /77%/.test(p.claim) ? { k: p.k, v: /\[2\][^\n]*SARS-CoV-2 city screening the positive predictive value was 77%/.test(p.source) ? 'ok' : 'unsupported', fix: '', why: 'not in excerpt' }
  : /Mammography/.test(p.claim) ? { k: p.k, v: 'mislabel', fix: B_PPV, why: 'value belongs to another claim' } : { k: p.k, v: 'ok', fix: '', why: '' });
const arastir = async (kaynak) => { const iz = { anlam: [] };
  const f = async (url, init) => { url = String(url);
    if (/api\.tavily\.com/.test(url)) return { ok: true, status: 200, json: async () => ({ results: TARAMA }) };
    if (/generativelanguage/.test(url)) { const g = JSON.parse(init.body), us = g.contents[0].parts.map((p) => p.text || '').join(''), sys = (g.systemInstruction && g.systemInstruction.parts[0].text) || '';
      if (/strict fact checker/.test(sys)) { const P = JSON.parse(us); iz.anlam.push(P); return gm(JSON.stringify({ r: P.map(denetci) })); }
      if (/SOURCES:/.test(us)) return gm(JSON.stringify(YAZAR));
      return /web research/i.test(sys) ? gm(JSON.stringify({ queries: ['screening test accuracy', 'predictive value screening'], en: 'screening test accuracy' })) : hataY(404); }
    return hataY(404); };
  const r = await istekKos({ action: 'research', topic: 'Screening test accuracy and predictive value', slideCount: 5, contentCount: 3, tone: 'academic', language: 'en', expandNotes: false }, f, kaynak); r.iz = iz; return r; };
test('S-A02 / K4 sunucu (gerçek istek yolu): sayı asetatın kendi kaynağında yoksa öteki kaynağın parçası AYNI anlam denetimi isteğine girer; denetçi "ok" derse kaynak bağı düzelir; değer başka iddianınsa uyarı kalır ve madde o kaynağa göre YENİDEN YAZILMAZ', async () => {
  const r = await arastir(); assert.equal(r.status, 200, JSON.stringify(r.j).slice(0, 300)); const S = r.j.slides, s1 = S.find((x) => x.title === YAZAR.slides[0].title), s3 = S.find((x) => x.title === YAZAR.slides[2].title);
  assert.ok(s1 && s3, S.map((x) => x.title).join(' | ')); assert.equal(r.iz.anlam.length, 1, 'tek anlam denetimi isteği (yeni model çağrısı yok)');
  const P = r.iz.anlam[0], pp = P.find((p) => p.claim === B_PPV), pm = P.find((p) => p.claim === B_MAM); assert.ok(pp && pm, 'iki iddia da denetime girdi');
  assert.match(pp.source, /\n\[2\] …[^\n]*SARS-CoV-2 city screening the positive predictive value was 77%/, 'çapraz parça öteki kaynaktan, sayının çevresinden'); assert.match(pp.source, /^\[1\] /, 'asetatın kendi kaynağı da duruyor');
  P.forEach((p) => assert.ok(p.source.length <= 1600, 'iddia başına parça bütçesi aşılmaz: ' + p.source.length)); assert.ok(P.filter((p) => /\n\[2\] …/.test(p.source)).length <= 2, 'yalnız sayısı eksik maddelere eklenir');
  assert.ok(!/\[2\]/.test(P.find((p) => /^Sensitivity/.test(p.claim)).source), 'sayısız maddeye çapraz parça eklenmez');
  /* "ok": bağ düzelir, uyarı yok, metin aynı */
  assert.deepEqual(s1.src, [1, 2], 'kaynak bağı düzeldi'); assert.deepEqual(s1.warn, []); assert.equal(s1.bullets[2], B_PPV);
  /* "mislabel" + başka iddianın cümlesi: madde değişmez, uyarı kalır, kaynak bağı eklenmez */
  assert.equal(s3.bullets[0], B_MAM, 'madde başka kaynağın bağlamına göre yeniden yazılmadı'); assert.deepEqual(s3.src, [1]); assert.deepEqual(s3.warn, [0]); assert.ok(s3.why && s3.why[0]);
  assert.equal(r.j.engine.anlam.capraz, 2); assert.equal(r.j.engine.anlam.caprazOk, 1);
  assert.ok(r.j.sources.every((k) => /cdc\.gov|nih\.gov/.test(k.url)), 'yeni kaynak eklenmedi: ' + r.j.sources.map((k) => k.url));
});
test('S-A02-M mutasyon: çapraz parçalı "mislabel" dalı kaldırılırsa madde öteki kaynağın cümlesiyle yeniden yazılır (S-A02 yakalar)', async () => {
  const a = '          if (c.dis != null && tur === "b" && r.v === "mislabel") {', i = SRV_K.indexOf(a); assert.ok(i > 0, 'dal yok'); const j = SRV_K.indexOf('continue; }', i); assert.ok(j > i);
  const r = await arastir(derle((SRV_K.slice(0, i) + SRV_K.slice(j + 'continue; }'.length)).replace('const E = new Set(R(eski)); if (R(fix).some((x) => !E.has(x))) return false; return FIX_HARIC.test(eski) === FIX_HARIC.test(fix); };', 'return true; };')));      /* FINAL-LIVE A2: fixKoru ikinci savunma hattı (yeni rakam "2" getiren düzeltme); eski kusuru görmek için ikisi birden kapatılır */ assert.equal(r.status, 200); const s3 = r.j.slides.find((x) => x.title === YAZAR.slides[2].title);
  assert.equal(s3.bullets[0], B_PPV, 'eski davranış: değer aynı diye madde başka iddiaya çevrildi');
});
test('S-K4 parça kaydı: sayısı asetatın kendi kaynağında olmayan madde için, destede atıf yapılan BAŞKA kaynaktaki pencere de saklanır (iddiaya bağlanmaz, en çok 4); hiç atıf yapılmamış kaynaktan parça alınmaz', () => {
  const PK = loadFromSource(SRV_PATH, ['PARCA_KAYNAK', 'PARCA_BOY', 'PARCA_TOPLAM', 'GUVENSIZ', 'parcaPencere', 'parcaAnahtar', 'parcaSayi', 'parcaIddia', 'parcaKur']);
  const dolgu = (n) => Array.from({ length: n }, (_, i) => 'Genel açıklama cümlesi ' + (i + 1) + ' burada yer alır.').join(' ');
  const srcs = [{ id: 1, text: 'Toplu taşıma filosu yenileniyor. ' + dolgu(6), snippet: 'Toplu taşıma filosu yenileniyor.' }, { id: 2, text: dolgu(5) + ' Kentte 2023 yılında 412 yeni otobüs hizmete girdi. ' + dolgu(5), snippet: 'Metro ve otobüs.' }, { id: 3, text: 'Bisiklet yolları 731 kilometreyi buldu. ' + dolgu(3), snippet: 'Bisiklet.' }];
  const slides = [{ title: 'Filo', bullets: ['Kentte 412 yeni otobüs hizmete girdi.', 'Toplu taşıma filosu yenileniyor.', 'Bisiklet yolları 731 kilometreyi buldu.'], stats: [], src: [1] }, { title: 'Metro', bullets: ['Genel açıklama cümlesi sürüyor ve ayrıntı veriyor.'], stats: [], src: [2] }];
  const once = JSON.stringify(slides), r = PK.parcaKur(slides, srcs); assert.equal(JSON.stringify(slides), once, 'asetatlar değişmez');
  const p2 = (r.parca.get(2) || []).map((p) => p.metin); assert.ok(p2.some((m) => /412 yeni otobüs/.test(m)), 'çapraz parça saklandı: ' + JSON.stringify(p2.map((m) => m.slice(0, 50))));
  p2.forEach((m) => assert.ok(m.length <= PK.PARCA_BOY && srcs[1].text.includes(m), 'parça kaynaktan birebir, ≤' + PK.PARCA_BOY));
  assert.ok(r.prov[0][0].kanit.every((k) => k.id === 1), 'iddianın kanıt bağı yalnız kendi kaynağı (sayının bulunması destek değildir)');
  assert.ok(!r.parca.get(3), 'atıf yapılmayan kaynaktan parça alınmaz (731)');
  /* sınır: 6 ayrı eksik sayı → en çok 4 çapraz parça */
  const cok = [{ id: 1, text: 'Genel metin. ' + dolgu(4), snippet: 'x' }].concat([0, 1, 2, 3, 4, 5].map((i) => ({ id: i + 2, text: dolgu(12) + ' Ölçüm değeri ' + (5100 + i * 111) + ' birim olarak kaydedildi. ' + dolgu(12), snippet: 'y' })));
  const cs = [{ title: 'A', bullets: [0, 1, 2, 3, 4, 5].map((i) => 'Ölçüm ' + (5100 + i * 111) + ' birim çıktı.'), stats: [], src: [1] }].concat([0, 1, 2, 3, 4, 5].map((i) => ({ title: 'B' + i, bullets: ['Genel açıklama cümlesi burada yer alır.'], stats: [], src: [i + 2] })));
  const rc = PK.parcaKur(cs, cok); let n = 0; [0, 1, 2, 3, 4, 5].forEach((i) => { if ((rc.parca.get(i + 2) || []).some((p) => p.metin.includes(String(5100 + i * 111)))) n++; }); assert.equal(n, 4, 'çapraz parça sınırı 4');
});
test('S-A06 sunucu istek sözleşmesi: cikar yalnız doğrulanmamış sayı kodlarında, ≤8, yalnız rakam ve hedef metinde geçen değer; sistem istemi kuralı taşır ve sınırın altında; toplu istem aynı kuraldan türer', () => {
  const S = sunucu(), M = 'Kentte 412 yeni otobüs var.', g = (o) => Object.assign({ action: 'icerik_onar', v: 1, dil: 'tr', kod: 'UNVERIFIED_NUMBERS', neden: 'x', baslik: 'B', hedefler: [{ element_id: 'u1', hash: S.idHash(M), metin: M }], baglam: [], parcalar: [] }, o);
  assert.deepEqual(S.onIstekTemizle(g({ cikar: ['412'] })).cikar, ['412']); assert.deepEqual(S.onIstekTemizle(g({})).cikar, [], 'alan isteğe bağlı (eski istemci)');
  [{ cikar: ['999'] }, { cikar: ['412'], kod: 'LONG_BULLETS' }, { cikar: ['412', '412'] }, { cikar: 'x' }, { cikar: ['otobüs'] }, { cikar: Array.from({ length: 9 }, (_, i) => String(i)) }].forEach((o) => assert.deepEqual(S.onIstekTemizle(g(o)), { hata: 'cikar' }, JSON.stringify(o)));
  assert.deepEqual(S.onIstekTemizle(g({ ek: 1 })), { hata: 'alan' }, 'bilinmeyen alan yine red');
  const u = (tm) => JSON.parse(JSON.parse(S.onGovde(tm)).messages[1].content); assert.deepEqual(u(S.onIstekTemizle(g({ cikar: ['412'] }))).removable_numbers, ['412']); assert.ok(!('removable_numbers' in u(S.onIstekTemizle(g({})))), 'liste yoksa modele alan gitmez');
  const sis = S.ON_SISTEM('tr'); assert.ok(sis.length < 4200, 'istem boyu: ' + sis.length); assert.match(sis, /removable_numbers/); assert.match(sis, /never add or change a number/); assert.match(sis, /Hedging words or an "unverified" label are not a repair/);
  assert.ok(sis.startsWith('You propose ONE small text repair for ONE slide of a presentation. Input is JSON:'), 'toplu istemin türediği ilk cümle yerinde');
  const TO = loadFromSource(SRV_PATH, ['ON_SISTEM', 'TO_SISTEM']).TO_SISTEM('tr'); assert.match(TO, /SEVERAL independent issues/); assert.match(TO, /removable_numbers/);
});
test('S-A06b toplu_onar (gerçek Deno.serve, taklit Gemini): çıkarılabilir sayı modele iş başına gider; sayıyı çıkaran öneri kabul, temkin etiketi "etkisiz", listede olmayan sayıyı silen öneri "sayi" diye reddedilir', async () => {
  const S = sunucu(), M = OTO + '\n' + AG2, is = (o) => Object.assign({ kod: 'UNVERIFIED_NUMBERS', neden: 'x', baslik: 'Veri özeti', hedefler: [{ element_id: 'u1', hash: S.idHash(M), metin: M }], baglam: [], parcalar: [], cikar: ['412'] }, o);
  const kos = async (yap, o) => { const gid = []; const f = async (url, init) => { if (!/generativelanguage/.test(String(url))) return hataY(404); const g = JSON.parse(init.body), J = JSON.parse(g.contents[0].parts.map((p) => p.text || '').join('')).jobs; gid.push(J);
      return gm(JSON.stringify({ repairs: J.map((j) => JSON.parse(yanit({ issue: j.issue, targets: j.targets }, 'wording_only', yap))) })); };
    const r = await istekKos({ action: 'toplu_onar', v: 1, dil: 'tr', isler: [is(o)] }, f); return { r, gid }; };
  let x = await kos(cikarSil); assert.equal(x.r.j.durum, 'tamam', JSON.stringify(x.r.j)); assert.deepEqual(x.gid[0][0].removable_numbers, ['412']); assert.equal(x.gid.length, 1, 'tek model isteği');
  assert.equal(x.r.j.oneriler[0].oneri.targets[0].replacement_text, OTO_SIZ + '\n' + AG2);
  x = await kos((t) => t.replace(' [1]', ' (kaynaklarla doğrulanmadı) [1]')); assert.ok(!x.r.j.oneriler[0].oneri && x.r.j.oneriler[0].hata === 'etkisiz', JSON.stringify(x.r.j.oneriler));
  x = await kos((t) => t.replace('2023 yılında 412 yeni otobüs', 'yeni otobüsler')); assert.equal(x.r.j.oneriler[0].hata, 'sayi', 'yıl listede değil');
  /* FINAL AF-02: kanıt parçası da çıkarılabilir sayı listesi de yoksa iş sağlayıcıya HİÇ gitmez (eskiden gidip "sayi" diye reddediliyordu; sonuç yine değişiklik yok, ama çağrı ve hak yok) */
  x = await kos(cikarSil, { cikar: undefined }); assert.equal(x.r.j.oneriler[0].hata, 'kanit_yok', 'liste yoksa hiçbir sayı düşemez, model çağrılmaz'); assert.equal(x.gid.length, 0, 'sağlayıcı çağrısı yok');
  x = await kos(cikarSil, { cikar: undefined, parcalar: [{ sid: 'w1abcd', pid: 'p' + S.idHash('w1abcd|' + 'Kaynak parçası 2023 yılı otobüs filosu.'), metin: 'Kaynak parçası 2023 yılı otobüs filosu.' }] }); assert.equal(x.r.j.oneriler[0].hata, 'sayi', 'parça varken eski yol: liste yoksa hiçbir sayı düşemez'); assert.ok(!('removable_numbers' in x.gid[0][0]));
});
test('S-A06c yeni istemci × eski sunucu: cikar alanını tanımayan sunucu "gecersiz/alan" derse istek alan olmadan BİR kez yinelenir (ilk istek modele ulaşmadı); cikar yoksa tek istek', async () => {
  const fn = sahteFn((g) => ('cikar' in g ? { v: 1, durum: 'gecersiz', neden: 'alan' } : { v: 1, durum: 'kota' })); let F = kur({ deck: otoDeste(), fn });
  let r = await F.onModel(F.onHedef(bulgular(F, 'UNVERIFIED_NUMBERS')[0], F.deck), F.deck); assert.equal(fn.n, 2); assert.deepEqual(fn.g.map((g) => 'cikar' in g), [true, false]); assert.equal(r.durum, 'kota');
  const fn2 = sahteFn(() => ({ v: 1, durum: 'gecersiz', neden: 'hash' })); F = kur({ deck: otoDeste(), fn: fn2 }); r = await F.onModel(F.onHedef(bulgular(F, 'UNVERIFIED_NUMBERS')[0], F.deck), F.deck); assert.equal(fn2.n, 1, 'başka nedenle geçersiz istek yinelenmez'); assert.equal(r.durum, 'gecersiz');
  const fn3 = sahteFn(() => ({ v: 1, durum: 'gecersiz', neden: 'alan' })); F = kur({ deck: otoDeste({ vaat: { istenen: 412 } }), fn: fn3 }); await F.onModel(F.onHedef(bulgular(F, 'UNVERIFIED_NUMBERS')[0], F.deck), F.deck); assert.equal(fn3.n, 1, 'cikar göndermeyen istek yinelenmez');
});


/* ====================================================================== A11: YAYIN KAPISI (saf) ====================================================================== */
const ykKur = (kaynak) => new Function(satir(kaynak, '  var qaOwn = ') + '\n' + cut(kaynak, '  var QA_KRITIK = ', '  var QA_PRI = ') + cut(kaynak, '  var YK_P1 = ', '  var YK_TR = ') + cut(kaynak, '  var ykSinif = function', '  };\n') + '  };\nreturn ykSinif;')();
test('A11a kapı sınıfı: kaynakta bulunamayan SAYI (tur "sayi") incelenir (P1); sayısız ifade P2 kalır; gerçek kritik kod P0', () => {
  const yk = ykKur(ink); assert.equal(yk('content', 'UNVERIFIED_NUMBERS', 'warning', 'sayi'), 1); assert.equal(yk('content', 'UNVERIFIED_NUMBERS', 'warning', 'ifade'), 2, 'sayısız ifade kapıyı yükseltmez');
  assert.equal(yk('content', 'UNVERIFIED_NUMBERS', 'warning'), 2, 'türü bilinmeyen eski bulgu eski sınıfta'); assert.equal(yk('content', 'CITATION_REF_MISSING', 'error'), 0); assert.equal(yk('content', 'UNSUPPORTED_NUMERIC_CLAIM', 'warning'), 1);
  const m = ink.replace("    if (kod === 'UNVERIFIED_NUMBERS' && tur === 'sayi' && onem !== 'info') return 1;\n", ''); assert.notEqual(m, ink);
  assert.equal(ykKur(m)('content', 'UNVERIFIED_NUMBERS', 'warning', 'sayi'), 2, 'mutasyon: kural kalkarsa doğrulanmamış sayı "uyarılarla hazır"a düşer');
});

/* ====================================================================== C: GERÇEK CHROME ====================================================================== */
const SON = '  if (me()) boot();\n\n  })();', KANCA = "  window.__K = { ic: function (src) { return eval(src); } };\n";
const cAs = (id, t, b) => ({ id, lay: 'list', v: 0, notes: 'Not ' + id + ' içeriği anlatır ve dinleyiciye bağlamı verir; konunun neden önemli olduğunu açıklar.', els: [{ id: id + 'h', type: 'h', text: t, x: 70, y: 46, w: 820, h: 74, size: 42 }, { id: id + 'u', type: 'ul', text: b.join('\n'), x: 70, y: 150, w: 820, h: 340, size: 22 }] });
const C_NUF = 'Türkiye nüfusu 2023 yılında 85,3 milyon kişi oldu', C_BIS = 'Kentte 2024 yılında 640 kilometre bisiklet yolu vardı', C_OTO = 'Kentte 2023 yılında 412 yeni otobüs hizmete girdi', C_MET = 'Metro hattı 2023 yılında 18 kilometre uzadı', C_GIO = 'Giotto yaşamdan çizim tekniğini yeniden başlattı.';
const cKay = () => { const ks = [kay('https://www.tuik.gov.tr/nufus', [C_NUF + '.']), kay('https://www.haber.com/goc', ['Göç hareketleri bölgeler arasında farklılaşıyor.']), kay('https://www.kent.gov.tr/bisiklet', [C_BIS + '.']), kay('https://www.metro.gov.tr/a', [C_MET + '.']), kay('https://www.ulasim.org/b', [C_MET + '.'])]; ks.forEach((k, i) => { k.n = i + 1; }); return ks; };
const cKapak = (id, t, lay) => ({ id, lay, notes: '', els: [{ id: id + 'h', type: 'h', text: t, x: 70, y: 200, w: 820, h: 90, size: 54 }] });
const cUyar = (D, i, l, y) => { const e = D.slides[i].els[1]; e.warn = [l]; e.why = { [l]: y || 'Bu değer atıf yapılan parçada geçmiyor.' }; };
/* asetat 2: yanlış kaynağa atıf ([2]), doğrusu [1] · 3: atıfsız, tek destekleyen kaynak [3] · 4: hiçbir kaynakta yok · 5: iki kaynak destekliyor · 6: sayısız, uyarılı iddia */
const cDeste = () => { const D = { id: 'dk93', title: 'Kent verileri', lang: 'tr', cur: 0, kaynaklar: cKay(), slides: [cKapak('k', 'Kent verileri', 'cover'),
    cAs('a1', 'Nüfus ve göç', [C_NUF + ' [2]', 'Göç hareketleri bölgeler arasında farklılaşıyor [2]', 'Kentleşme hızı bölgeden bölgeye değişiyor.']), cAs('a2', 'Bisiklet altyapısı', [C_BIS, 'Bisiklet yolları kent merkezini kıyıya bağlıyor.', 'Yeni güzergâhlar planlanıyor.']),
    cAs('a3', 'Otobüs filosu', [C_OTO + ' [2]', 'Filonun yenilenmesi sürüyor.', 'Duraklar erişilebilir hâle getiriliyor.']), cAs('a4', 'Metro ağı', [C_MET, 'Metro ağı çevre ilçelere ulaşıyor.', 'Aktarma merkezleri yenileniyor.']),
    cAs('a5', 'Sanat tarihi notu', [C_GIO, 'Atölyeler usta-çırak ilişkisiyle çalışırdı.', 'Perspektif yeni bir anlatım dili getirdi.']), cKapak('son', 'Teşekkürler', 'end')] };
  cUyar(D, 1, C_NUF + ' [2]'); cUyar(D, 2, C_BIS); cUyar(D, 3, C_OTO + ' [2]'); cUyar(D, 4, C_MET); cUyar(D, 5, C_GIO, 'Kaynak bunun tersini söylüyor.'); return D; };
/* kanıtsız deste: sayı hiçbir kaynak parçasında aynı iddiayla geçmiyor ([1] aynı rakamı BAŞKA şey için taşıyor) */
const cKanitsiz = () => { const ks = [kay('https://www.kent.gov.tr/a', ['Kentte 412 yeni yolcu durağı yenilendi.']), kay('https://www.haber.com/b', ['Filonun yenilenmesi sürüyor.'])]; ks.forEach((k, i) => { k.n = i + 1; });
  const D = { id: 'dk93b', title: 'Kent verileri', lang: 'tr', cur: 0, kaynaklar: ks, slides: [cKapak('k', 'Kent verileri', 'cover'), cAs('b1', 'Otobüs filosu', [C_OTO + ' [2]', 'Filonun yenilenmesi sürüyor [2]', 'Duraklar erişilebilir hâle getiriliyor.']), cKapak('son', 'Teşekkürler', 'end')] };
  cUyar(D, 1, C_OTO + ' [2]'); return D; };
const C_GOVDE = (D, D2) => `await sakin(); var K = window.__K, AGS = 0; window.supabaseClient.functions.invoke = function () { AGS++; return Promise.reject(new Error('test: ağ yok')); };
  var yukle = async function (j) { K.ic('deck = ' + j + '; renderAll(); 1'); await K.ic('yaziHazirSoz()'); await bekle(400); };
  var bul = "qaListe(deck).bulgu.map(function (x) { return { c: x.code, s: x.slideIndex, sev: x.severity, tur: x.tur || null, fix: x.fix || null }; })";
  var kapi = "(function () { var y = yayinKarar(deck, { issues: [] }); return { durum: y.durum, p0: y.kod.p0, p1: y.kod.p1 }; })()";
  var txt = "deck.slides.map(function (s) { return arr(s.els).map(function (e) { return e.text || ''; }).join('\\\\n'); })";
  var warn = "deck.slides.map(function (s) { return arr(s.els).map(function (e) { return e.warn || null; }).filter(Boolean); })";
  var bas = "imBas = { d: deck, n: undoS.length, top: undoS[undoS.length - 1] }; 1";
  await yukle(${JSON.stringify(JSON.stringify(D))});
  R.qa0 = K.ic(bul); R.kapi0 = K.ic(kapi); R.txt0 = K.ic(txt);
  R.plan = K.ic("(function () { var P = imPlan(deck, qaListe(deck).bulgu, false); return { oto: P.oto.map(function (p) { return [p.tur, p.x.code, p.x.slideIndex, p.onay ? 1 : 0, p.P ? p.P.secenek : null]; }), model: P.model.map(function (m) { return [m.x.code, m.x.slideIndex]; }) }; })()");
  var u0 = K.ic('undoS.length'); K.ic(bas);
  R.sonra = K.ic('imKanitSonra(deck)'); R.undo1 = K.ic('undoS.length') - u0; R.txt1 = K.ic(txt); R.warn1 = K.ic(warn); R.qa1 = K.ic(bul); R.kapi1 = K.ic(kapi); R.ags = AGS; R.kay1 = K.ic('JSON.stringify(deck.kaynaklar)');
  R.sonra2 = K.ic('imKanitSonra(deck)'); R.undo2 = K.ic('undoS.length') - u0;
  /* #93 T3b (bilinçli beklenti değişikliği): toplu onarım kapısı artık tek öneri kapısından (onKapali) AYRI; 'icerik_onarim' kapalı yanıtı toplu onarımı
     kapatmaz. Bu ölçüm "model işi yokken panel"i görmek istiyor → toplu kapının kendi işareti (imKapaliT) kullanılır. Sınanan şey (C-A01) aynı. */
  R.html = K.ic("imBolum(deck, qaListe(deck).bulgu)"); K.ic('imKapaliT = Date.now(); 1'); R.html2 = K.ic("imBolum(deck, qaListe(deck).bulgu)"); K.ic('imKapaliT = 0; 1');
  K.ic('undo(); 1'); R.txtGeri = K.ic(txt); R.warnGeri = K.ic(warn);
  /* kullanıcı basımdan sonra bir şey yaptıysa (geri al yığını değişti) geç adım dokunmaz */
  K.ic("imBas = { d: deck, n: undoS.length, top: undoS[undoS.length - 1] }; undoS.push(snap()); 1"); R.dokunuldu = K.ic('imKanitSonra(deck)'); R.txtDok = K.ic(txt);
  /* gerçek kritik bulgu: kaynakçada olmayan atıf numarası */
  K.ic("deck.slides[3].els[1].text = deck.slides[3].els[1].text.replace('Filonun yenilenmesi sürüyor.', 'Filonun yenilenmesi sürüyor [9].'); 1"); R.qaK = K.ic(bul).filter(function (x) { return x.sev === 'error'; }); R.kapiK = K.ic(kapi);
  K.ic(bas); R.sonraK = K.ic('imKanitSonra(deck)'); R.kapiK2 = K.ic(kapi); R.txtK = K.ic(txt);
  K.ic("deck.slides[3].els[1].text = deck.slides[3].els[1].text.replace(' [9].', '.'); 1"); R.kapiS = K.ic(kapi);
  K.ic("[1, 2, 3, 4].forEach(function (i) { deck.slides[i].els[1].warn = null; deck.slides[i].els[1].why = null; }); 1"); R.kapiI = K.ic(kapi); R.qaI = K.ic(bul);
  /* kanıtsız deste */
  await yukle(${JSON.stringify(JSON.stringify(D2))}); var a0 = AGS, d0 = K.ic('JSON.stringify(deck)'), u2 = K.ic('undoS.length'); R.qaB = K.ic(bul); K.ic(bas);
  R.planB = K.ic("(function () { var P = imPlan(deck, qaListe(deck).bulgu, true); return P.oto.map(function (p) { return [p.tur, p.x.code, p.onay ? 1 : 0, p.P ? p.P.secenek : null]; }); })()");
  R.sonraB = K.ic('imKanitSonra(deck)'); R.ayniB = K.ic('JSON.stringify(deck)') === d0; R.undoB = K.ic('undoS.length') - u2; R.agsB = AGS - a0; R.kapiB = K.ic(kapi); R.qaB2 = K.ic(bul);`;
const cKos = async (kaynak, ad) => { const Z = duzenek({ ink: kaynak.replace(SON, () => KANCA + SON) }); try { return await Z.kos(ad + '.html', ad, Z.sayfa('ok', 1, 0, C_GOVDE(cDeste(), cKanitsiz())), ['--virtual-time-budget=60000']); } finally { Z.temizle(); } };
if (!CHROME) console.log('  ATLANDI  C-A06, C-A07, C-A08, C-A11, C-A01, C-A08-M (gerçek Chrome): Chrome yok — CHROME_BIN ile yol verin. Bu testler GEÇTİ sayılmadı.');
else {
  let CR = null; const cr = async () => { if (!CR) CR = cKos(ink, 'k93'); const r = await CR; if (r.hata) throw new Error(r.hata); return r; };
  const kod = (q, c) => q.filter((x) => x.c === c).map((x) => x.s);
  test('C-A06 geç kanıt onarımı (gerçek uygulama kodu): otomatik kanıt kontrolünden sonraki adım model/ağ çağırmadan, yalnız mevcut kaynağın AYNI iddiayı verdiği satırlara atıf ekler; tek geri al adımı; ikinci kez koşmaz', async () => {
    const r = await cr(); assert.deepEqual(kod(r.qa0, 'UNVERIFIED_NUMBERS'), [1, 2, 3, 4, 5]); assert.equal(r.sonra, true); assert.equal(r.ags, 0, 'ağ/model çağrısı yok'); assert.equal(r.undo1, 1, 'tek geri al adımı');
    assert.equal(r.txt1[2].split('\n')[1], C_BIS + ' [3]', 'tek destekleyen kaynağın atfı eklendi'); assert.deepEqual(r.warn1[2], [], 'yeniden denetimde uyarı kalktı');
    assert.equal(r.kay1, JSON.stringify(cKay()), 'kaynak kaydına ekleme yok'); assert.deepEqual(r.txt1.map(sayilar), r.txt0.map(sayilar), 'hiçbir sayı eklenmedi/değişmedi/silinmedi');
    assert.equal(r.sonra2, false, 'yapacak iş kalmayınca ikinci koşu hiçbir şey yapmaz'); assert.equal(r.undo2, 1);
    assert.deepEqual(r.txtGeri, r.txt0, 'tek geri al her şeyi geri getirir'); assert.deepEqual(r.warnGeri[1], [[C_NUF + ' [2]']], 'uyarılar da geri gelir');
    assert.equal(r.dokunuldu, false, 'kullanıcı araya girdiyse geç adım dokunmaz'); assert.deepEqual(r.txtDok, r.txt0);
    assert.match(r.html, /data-im-oto/, 'yapılan iş panelde görünür'); assert.ok(r.html.includes('atıf satırı destekleyen kaynağa düzeltildi'), 'sonuç iletisi');
  });
  test('C-A07 yanlış atıf → doğru mevcut kaynak: tek destekleyen kaynak varsa atıf onaysız taşınır; iki kaynak TAM destekliyorsa da onaysız uygulanır (#95-R1 §5); kısmi destek onaylı kalır', async () => {
    const r = await cr(); assert.deepEqual(r.qa0.filter((x) => x.c === 'CITATION_MISMATCH').map((x) => [x.s, x.fix.cik, x.fix.ekle]), [[1, ['2'], ['1']]]);
    assert.equal(r.txt1[1].split('\n')[1], C_NUF + ' [1]', 'atıf doğru kaynağa taşındı'); assert.equal(r.txt1[1].split('\n')[2], 'Göç hareketleri bölgeler arasında farklılaşıyor [2]', 'öteki satırın atfı yerinde');
    assert.deepEqual(r.warn1[1], []); assert.deepEqual(kod(r.qa1, 'CITATION_MISMATCH'), []);
    /* #95-R1 §5 (bilinçli sözleşme değişikliği): iki kaynak da satırı TAM destekliyor → teslimden önce otomatik atıf (önce onay bekliyordu); yalnız o satır değişir */
    assert.deepEqual(r.plan.oto.filter((p) => p[2] === 4), [['yerel', 'UNVERIFIED_NUMBERS', 4, 0, 'atifdz']], 'iki tam aday: onaysız'); const a0 = r.txt0[4].split('\n'), a1 = r.txt1[4].split('\n');
    assert.equal(a1[1], a0[1] + ' [4]', 'atıf eklendi, metin aynı'); assert.deepEqual(a1.filter((l, i) => i !== 1), a0.filter((l, i) => i !== 1), 'komşu satırlar birebir'); assert.deepEqual(r.warn1[4], [], 'uyarı kalktı');
  });
  test('C-A08 kanıt yoksa hiçbir yol kaynak, sayı, adres ya da atıf eklemez: rakamı başka iddia için taşıyan kaynağa atıf yapılmaz; deste bayt bayt aynı, ağ yok, bulgu ve kapı durur', async () => {
    const r = await cr(); assert.deepEqual(kod(r.qaB, 'UNVERIFIED_NUMBERS'), [1]); assert.deepEqual(r.planB.filter((p) => !p[2]), [], 'onaysız iş yok: ' + JSON.stringify(r.planB));
    assert.ok(!r.planB.some((p) => p[0] === 'atifduz' || p[3] === 'atifdz'), 'atıf önerisi de yok'); assert.equal(r.sonraB, false); assert.equal(r.ayniB, true, 'deste değişmedi'); assert.equal(r.undoB, 0); assert.equal(r.agsB, 0);
    assert.deepEqual(kod(r.qaB2, 'UNVERIFIED_NUMBERS'), [1], 'bulgu kalır'); assert.equal(r.kapiB.durum, 'needs_review');
    /* karışık destede de: hiçbir kaynakta olmayan sayı (asetat 4) olduğu gibi kalır */
    assert.equal(r.txt1[3], r.txt0[3]); assert.deepEqual(r.warn1[3], [[C_OTO + ' [2]']]); assert.ok(kod(r.qa1, 'UNVERIFIED_NUMBERS').includes(3));
  });
  test('C-A11 yayın kapısı: çözülmemiş gerçek kritik bulgu "hazır değil"de kalır (onarım adımı kapıyı gevşetmez); çözülmemiş doğrulanmamış sayı "inceleme gerekli"de kalır; yalnız sayısız ifade kaldıysa P1 değildir', async () => {
    const r = await cr(); assert.equal(r.kapi0.durum, 'needs_review'); assert.equal(r.kapi1.durum, 'needs_review', 'iki satır düzeldi ama çözülmemiş sayılar var'); assert.deepEqual(r.kapi1.p1, ['UNVERIFIED_NUMBERS']);
    assert.deepEqual(r.qaK.map((x) => [x.c, x.s]), [['CITATION_REF_MISSING', 3]]); assert.equal(r.kapiK.durum, 'not_ready'); assert.equal(r.sonraK, true, 'onarım adımı yine çalıştı'); assert.equal(r.kapiK2.durum, 'not_ready', 'kritik bulgu yerinde');
    assert.deepEqual(r.kapiK2.p0, ['CITATION_REF_MISSING']); assert.ok(/\[9\]/.test(r.txtK[3]), 'kritik bulgunun metni sessizce silinmedi');
    assert.equal(r.kapiS.durum, 'needs_review'); assert.deepEqual(r.kapiS.p1, ['UNVERIFIED_NUMBERS']);
    assert.deepEqual(r.qaI.filter((x) => x.c === 'UNVERIFIED_NUMBERS').map((x) => [x.s, x.tur]), [[5, 'ifade']]); assert.deepEqual(r.kapiI.p1, [], 'sayısız ifade kapıyı "inceleme"ye yükseltmez'); assert.ok(r.kapiI.durum !== 'needs_review' && r.kapiI.durum !== 'not_ready', r.kapiI.durum);
  });
  test('C-A01 panel: sayısız uyarılı satır ayrı ailede ("ifade") görünür ve "sarı sayıları karşılaştır" ipucunu ALMAZ', async () => {
    const r = await cr(), li = (h) => (h.match(/<li data-im-aile="[^"]*"[\s\S]*?<\/li>/g) || []), ifade = li(r.html2).filter((x) => /data-im-aile="[^"]*:ifade"/.test(x)), sayi = li(r.html2).filter((x) => /data-im-aile="diger:UNVERIFIED_NUMBERS"/.test(x));
    assert.equal(ifade.length, 1, 'ifade ailesi'); assert.equal(sayi.length, 1, 'sayı ailesi ayrı'); assert.ok(ifade[0].includes(F0.UY_IFADE_ONERI[0]), ifade[0].replace(/<[^>]+>/g, ' ')); assert.ok(!/Sarı sayıları/.test(ifade[0]), 'sayı ipucu yok');
    assert.ok(/asetat<\/span> 6/.test(ifade[0]) && !/asetat<\/span> 6/.test(sayi[0]), 'sayısız satır sayı ailesine karışmaz');
  });
  test('C-A08-M mutasyon (gerçek uygulama): "aynı iddiayı destekliyor" koşulu kaldırılırsa rakamı başka iddia için taşıyan kaynağa atıf ÖNERİLİR (C-A08 yakalar); ikinci savunma (konu köklerinin tam örtüşmesi) otomatik uygulamayı yine durdurur', async () => {
    const m = ink.replace("var kr = idKarar(m, { parcalar: P }); if (kr.durum !== 'supported') { var da = onDilAsiri(m, P); return da ? { kanit: da, tam: false, dil: 1 } : null; }", () => 'var kr = { kullanilan: P };'); assert.notEqual(m, ink, 'mutasyon uygulanmadı');
    const r = await cKos(m, 'k93m'); if (r.hata) throw new Error(r.hata); assert.ok(r.planB.some((p) => p[0] === 'atifduz' || p[3] === 'atifdz'), 'bozuk davranış: çıplak sayı atıf önerir: ' + JSON.stringify(r.planB));
    assert.ok(r.planB.every((p) => p[2] === 1), 'kısmi örtüşme onaysız uygulanmaz'); assert.equal(r.sonraB, false); assert.equal(r.ayniB, true);
  });
}

/* ---------- #95-R1 §3: yapısal bağ ≠ anlamsal destek · Rönesans 1550 (TR satır ↔ EN parça) ---------- */
const R_SAT = 'Vasari 1550 yılında Sanatçıların Hayatları eserini yayımladı [1, 2]', R_M = 'Vasari 1550 yılında Sanatçıların Hayatları eserini yayımladı';
const R_KAY = () => [kay('https://www.a.com/1', ['Floransa, Rönesans sanatının merkeziydi.']), kay('https://www.b.com/2', ['Medici ailesi sanatçıları destekledi.']), kay('https://www.c.com/3', ['Leonardo 1503 yılında Mona Lisa üzerinde çalışmaya başladı.']),
  kay('https://www.d.com/4', ['Giorgio Vasari published the Lives of the Most Excellent Painters, Sculptors, and Architects in 1550.']), kay('https://www.e.com/5', ['In 1550 Julius III was elected pope after a long conclave.'])];
const R_CM = (ekle) => ({ id: 'CITATION_MISMATCH@2', code: 'CITATION_MISMATCH', severity: 'warning', slideIndex: 1, els: ['u1'], why: [], sources: ['content'], fix: { sat: R_SAT, cik: ['1', '2'], ekle } });
test('R1-A3 Rönesans 1550: doğru pasaj ([4], İngilizce) varken atıf düzeltmesi önerilir (onaylı; dil aşırı eşlik anlamı kanıtlamaz); aynı yıl başka olay ([5] Julius III) reddedilir; aynı dilde tam destek önceki gibi onaysız', () => {
  let F = kur({ deck: deste(['Rönesans sanatı İtalya kentlerinde gelişti.', R_SAT], R_KAY()) }); const reg = F.kyKayit(F.deck), sid = (n) => Object.keys(reg).filter((k) => reg[k].n === n)[0];
  const d4 = F.onKaynakDestek(R_M, sid(4), reg); assert.ok(d4 && d4.tam === false && d4.dil === 1, JSON.stringify(d4));
  assert.equal(F.onKaynakDestek(R_M, sid(5), reg), null, 'aynı yıl, başka özne: destek değil'); [1, 2, 3].forEach((n) => assert.equal(F.onKaynakDestek(R_M, sid(n), reg), null, 'ilgisiz kaynak ' + n));
  let is = F.imAtifDuz(F.deck, R_CM(['4'])); assert.ok(is && is.onay === 1, JSON.stringify(is)); assert.deepEqual(is.fx.ekle, ['4']);
  assert.equal(F.imAtifDuz(F.deck, R_CM(['5'])), null, 'yanlış olaya bağlanmaz: iş yok'); is = F.imAtifDuz(F.deck, R_CM(['4', '5'])); assert.deepEqual(is && is.fx.ekle, ['4'], 'yalnız destekleyen kaynak hedef');
  /* aynı dil (bekçi aynı): tam destek onaysız */
  const ks = R_KAY(); ks[3] = kay('https://www.d.com/4', ['Giorgio Vasari 1550 yılında Sanatçıların Hayatları adlı eserini yayımladı.']);
  F = kur({ deck: deste(['Rönesans sanatı İtalya kentlerinde gelişti.', R_SAT], ks) }); is = F.imAtifDuz(F.deck, R_CM(['4'])); assert.ok(is && is.onay === 0, JSON.stringify(is));
  /* aynı dilde ilgisiz parça dil aşırı yola GİRMEZ (gevşeme yok) */
  const ks2 = R_KAY(); ks2[3] = kay('https://www.d.com/4', ['Vasari 1550 yılında Roma’ya taşındı ve kilise için fresk yaptı.']);
  F = kur({ deck: deste(['Rönesans sanatı İtalya kentlerinde gelişti.', R_SAT], ks2) }); const r2 = F.kyKayit(F.deck); assert.equal(F.onKaynakDestek(R_M, Object.keys(r2).filter((k) => r2[k].n === 4)[0], r2), null, 'aynı dil: idKarar karar verir');
});
test('R2-S3 dil aşırı aday altı ayrım: doğru olay → onaylı aday (asla tam/SUPPORTED); aynı kişi+yıl başka olay, aynı sayı başka ölçü, olumsuzluk, eksik sayı → aday değil; tanınmayan ilişki → yine yalnız onaylı (tam değil)', () => {
  const tek = (m, en) => { const F = kur({ deck: deste(['Rönesans sanatı İtalya kentlerinde gelişti.', m + ' [1]'], [kay('https://www.d.com/4', [en])]) }); const reg = F.kyKayit(F.deck), sid = Object.keys(reg)[0];
    return { d: F.onKaynakDestek(m, sid, reg), k: F.idKarar(m, { parcalar: reg[sid].parca.map((p) => ({ sid, pid: p.pid, metin: p.metin })) }).durum }; };
  let r = tek(R_M, 'Giorgio Vasari published the Lives of the Most Excellent Painters, Sculptors, and Architects in 1550.'); assert.ok(r.d && r.d.tam === false && r.d.dil === 1, '1 doğru olay: onaylı aday'); assert.notEqual(r.k, 'supported');
  assert.equal(tek(R_M, 'In 1550 Giorgio Vasari moved to Rome to work for the new pope.').d, null, '2 aynı kişi + yıl, başka olay (taşındı ≠ yayımladı)');
  assert.equal(tek('Floransa 1550 yılında 60 bin kişilik bir kentti', 'In 1550 Florence spent 60% of its public budget on art.').d, null, '3 aynı sayı, başka ölçü (bin kişi ≠ %)');
  assert.equal(tek('Vasari 1550 yılında Sanatçıların Hayatları eserini yayımlamadı', 'Giorgio Vasari published the Lives of the Most Excellent Painters in 1550.').d, null, '4 olumsuzluk (yayımlamadı ↔ published)');
  assert.equal(tek('Vasari 1550 yılında eserini yayımladı', 'Giorgio Vasari did not publish the Lives in 1550; the book appeared in 1568.').d, null, '4b olumsuzluk ters yön');
  r = tek('Medici ailesi 1434 yılında Floransa yönetimini ele aldı', 'In 1434 the Medici family was exiled from Florence by its rivals.'); assert.ok(!r.d || r.d.tam === false, '5 tanınmayan ilişki: en çok onaylı aday'); assert.notEqual(r.k, 'supported');
  assert.equal(tek('Vasari 1550 ve 1568 yıllarında eserini yayımladı', 'Giorgio Vasari published the Lives of the Painters in 1550.').d, null, '6 eksik destek (1568 parçada yok)');
});
test('R2-S3-M mutasyon: olay sınıfı/olumsuzluk/ölçü ayrımı kaldırılırsa yanlış adaylar geçer', () => {
  const fab = fabKur({ b53: B53.replace('        return onDilAyni(m, c.c); });', '        return true; });') });
  const F = kur({ deck: deste(['x', R_M + ' [1]'], [kay('https://www.d.com/4', ['In 1550 Giorgio Vasari moved to Rome to work for the new pope.'])]), fab }); const reg = F.kyKayit(F.deck);
  assert.ok(F.onKaynakDestek(R_M, Object.keys(reg)[0], reg), 'mutasyon ısırmadı');
});
test('R1-A3-M mutasyon: dil aşırı yedek kaldırılırsa doğru [4] pasajı bulunmaz (canlı v94 07 davranışı)', () => {
  const fab = fabKur({ b53: B53.replace("var da = onDilAsiri(m, P); return da ? { kanit: da, tam: false, dil: 1 } : null;", 'return null;') });
  const F = kur({ deck: deste(['Rönesans sanatı İtalya kentlerinde gelişti.', R_SAT], R_KAY()), fab }); assert.equal(F.imAtifDuz(F.deck, R_CM(['4'])), null);
});
test('R1-A1 yapısal bağ anlamsal destek değildir: satır [5]e (geçerli kimlik, Julius III) ya da [1]e (ilgisiz) bağlı olsa da iddia "unverified" kalır ve #50 yerel karar "supported" demez; bağ kimliği (sid) numaradan bağımsızdır', () => {
  for (const b of [5, 1]) { const ks = R_KAY(), d = deste(['Rönesans sanatı İtalya kentlerinde gelişti.', R_M + ' [' + b + ']'], ks, { bag: [b] }), F = kur({ deck: d });
    const r = d.slides[1].els[1].iddia.filter((x) => /Vasari/.test(x.text))[0]; assert.ok(r && r.durum === 'unverified', JSON.stringify(r)); assert.deepEqual(r.kanit.map((k) => k.sid), [ks[b - 1].sid], 'bağ sid ile');
    const P = ks[b - 1].parca.map((p) => ({ sid: ks[b - 1].sid, pid: p.pid, metin: p.metin })); assert.notEqual(F.idKarar(R_M, { parcalar: P }).durum, 'supported', 'kaynak ' + b);
    ks.forEach((k, i) => { k.n = 10 + i; }); assert.deepEqual(F.kyKayit(d)[ks[b - 1].sid].parca.map((p) => p.pid), ks[b - 1].parca.map((p) => p.pid), 'yeniden numaralamada parça bağı aynı'); }
});

/* ---------- #95-R1 §6: düşen plan maddesi kaybolmaz; kanıt yeterliyse aynı başlıkla onaylı tamamlama, yetmezse taslak eksik ---------- */
const D6 = cut(ink, '  var syDusen = function', '  var sayiNeden = function') + satir(ink, '  var imSayim = function') + '\n' + cut(ink, '  var imDusenKur = function', '  var imBolumEkle = function');
const fab6 = new Function(...FAB_ARG, KS + KB + IB + K52 + B53 + QA + BVS + STUB + ATF + 'var pqT = function (a) { return a; };\n' + D6 + ';return { syDusen: syDusen, syDusenMetin: syDusenMetin, imDusenKur: imDusenKur, imDusenEkle: imDusenEkle, get deck() { return deck; } };');
const d6 = (ps, dusen) => { const ks = [kay('https://www.who.int/a', ps), kay('https://b.org/2', ['Tarama programları erken tanıyı destekliyor ve maliyeti düşürüyor.'])], d = deste(['Tarama testleri hastalığı erken yakalamayı amaçlar.', 'Pozitif sonuç ek testle doğrulanır.'], ks);
  d.yol = { k: 'research', istek: 4, tam: 1, uret: d.slides.map((s) => s.id), dusen }; return d; };
const DUS = [{ id: 'p3', baslik: 'Duyarlılık ve özgüllük kavramları', amac: 'tanim', neden: 'bos' }, { id: 'p5', baslik: 'Tek madde', amac: null, neden: 'birlesen', hedef: 'p4' }];
test('R1-S6 düşen bölüm: künye kimlik/başlık/amaç/neden taşır (içerik yok); kaynak parçaları başlığı ve plan amacını karşılıyorsa AYNI başlıkla onaysız (yoksa onaylı) tamamlama, yeni sayı yok; parça yetmezse iş yok (taslak eksik kalır, dolgu yok); başlık zaten destedeyse yinelenmez', () => {
  let F = kur({ deck: d6(['Duyarlılık, hastalığı olan kişilerde testin pozitif çıkma oranıdır ve tarama testlerinin temel kavramıdır.', 'Özgüllük ise hastalığı olmayan kişilerde testin negatif çıkma oranını ve duyarlılık ile dengesini anlatır.'], DUS), fab: fab6 });
  const L = F.syDusen(F.deck.yol.dusen); assert.deepEqual(L, [{ id: 'p3', t: 'Duyarlılık ve özgüllük kavramları', amac: 'tanim', neden: 'bos' }, { id: 'p5', t: 'Tek madde', amac: null, neden: 'birlesen' }]);
  assert.match(F.syDusenMetin(F.deck.yol.dusen), /Düşen bölüm \(kaynakla doğrulanınca boş kaldı\): “Duyarlılık ve özgüllük kavramları”\./); assert.doesNotMatch(F.syDusenMetin(F.deck.yol.dusen), /Tek madde/, 'birleşen madde içerik kaybı değil');
  const is = F.imDusenEkle(F.deck, { code: 'SLIDE_COUNT_UNDER' }); assert.ok(is && is.tur === 'bolum' && is.onay === 0 && is.dusen.id === 'p3', JSON.stringify(is));      /* #95-R2 §5: kapsam + amaç + güven tamam → onaysız (teslim öncesi otomatik) */
  /* #95-R2 §5 karşı örnekler: iki birebir cümle tek başına yetmez */
  const amacli = (amac, ek) => { const G = kur({ deck: d6(['Duyarlılık, hastalığı olan kişilerde testin pozitif çıkma oranıdır ve tarama testlerinin temel kavramıdır.', 'Özgüllük ise hastalığı olmayan kişilerde testin negatif çıkma oranını ve duyarlılık ile dengesini anlatır.'], DUS), fab: fab6 }); G.deck.yol.dusen[0].amac = amac; if (ek) ek(G.deck); return G.imDusenEkle(G.deck, { code: 'SLIDE_COUNT_UNDER' }); };
  assert.equal(amacli('critique').onay, 1, 'amaç eleştiri/sınırlılık, cümleler yalnız tanım → onay');
  assert.equal(amacli('definition').onay, 0, 'amaç tanım, cümleler tanım → onaysız');
  assert.equal(amacli('chronology').onay, 1, 'amaç kronoloji, cümlelerde tarih yok → onay');
  assert.equal(amacli('definition', (dk) => { dk.kaynaklar[0].kalite = { guvenilir: false }; }).onay, 1, 'güvenilmez işaretli kaynak → onay');
  const B = F.imDusenKur(F.deck, is.dusen); assert.equal(B.t, 'Duyarlılık ve özgüllük kavramları'); assert.equal(B.b.length, 2); assert.ok(B.b.every((x) => / \[1\]$/.test(x)), 'atıflı birebir cümle');
  /* parça başlığı karşılamıyor → iş yok */
  F = kur({ deck: d6(['Hastane bütçeleri her yıl yeniden planlanır ve yönetim kurulunca onaylanır.'], DUS), fab: fab6 }); assert.equal(F.imDusenEkle(F.deck, { code: 'SLIDE_COUNT_UNDER' }), null, 'kanıt yetmez: taslak eksik kalır');
  /* sayı tamamsa iş yok */
  F = kur({ deck: d6(['Duyarlılık, hastalığı olan kişilerde testin pozitif çıkma oranıdır ve tarama testlerinin temel kavramıdır.', 'Özgüllük ise hastalığı olmayan kişilerde testin negatif çıkma oranını ve duyarlılık ile dengesini anlatır.'], DUS), fab: fab6 }); F.deck.yol.istek = 3;
  assert.equal(F.imDusenEkle(F.deck, { code: 'SLIDE_COUNT_UNDER' }), null, 'istenen sayı dolu');
  /* bozuk künye süzülür */
  assert.deepEqual(F.syDusen([{ id: 'x;drop', baslik: '<b>Başlık</b>', amac: 'Tanım!', neden: 'bos' }, { baslik: 'X', neden: 'baska' }, null]), [{ id: null, t: 'bBaşlık/b', amac: null, neden: 'bos' }]);
});

/* #95-R3 §6: birebir (≥6 sözcük) hızlı destek yolu yalnız DOĞRUDAN destekte tam sayılır. Eşleşmenin bulunduğu cümlenin geri kalanı (ve aynı parçadaki
   sonraki cümle) iddianın kapsamını değiştiriyorsa (olumsuz bağlam, başka çalışmaya atıf, hipotez, sonradan çürütülme, özel koşul, iddiada olmayan
   dönem/sayı, daha uzun özel ad) birebir yol tam vermez: eski kök kapsamı kuralına düşer ya da hiç destek yoktur. */
const R3_BIR = (m, p, dil) => { const F = kur({ deck: deste(['Giriş satırı burada.', m + ' [1]'], [kay('https://www.r3.org/1', [p])]) }); const reg = F.kyKayit(F.deck), sid = Object.keys(reg)[0]; return F.onKaynakDestek(m, sid, reg); };
test('R3-S6 birebir destek karşı örnekleri: Sudan/South Sudan, aynı kişi+yıl başka olay, aynı metrik başka dönem, olumsuz bağlam, başka çalışmadan aktarma, hipotez, sonradan çürütülme, özel koşul → onaysız tam yok; doğrudan destek → tam', () => {
  const tam = (m, p) => { const d = R3_BIR(m, p); return !!(d && d.tam); };
  assert.ok(tam('Sudan’s inflation rate was 77% in 2023.', 'Sudan’s inflation rate was 77% in 2023.'), '9 tam ve doğrudan destek');
  assert.ok(tam('Vasari published the Lives of the Artists in 1550.', 'Giorgio Vasari published the Lives of the Artists in 1550, in Florence.'), '9b doğrudan destek (sonraki yer eki kapsamı daraltmaz)');
  const yok = [
    ['1 Sudan / South Sudan', 'Sudan’s inflation rate was 77% in 2023.', 'South Sudan’s inflation rate was 77% in 2023.'],
    ['2 aynı kişi + yıl, başka olay', 'In 1550 Vasari published the Lives of the Artists.', 'In 1550 Vasari published the Lives of the Artists was a rumour; he moved to Rome that year.'],
    ['3 aynı metrik, başka dönem', 'the unemployment rate in the region was 5.1%.', 'In 2009 the unemployment rate in the region was 5.1%, the highest of the decade.'],
    ['4 olumsuz bağlam', 'the new drug reduced mortality by 20% in adults.', 'It is not true that the new drug reduced mortality by 20% in adults.'],
    ['4b olumsuz bağlam TR', 'yeni ilaç yetişkinlerde ölüm oranını %20 azalttı.', 'Yeni ilaç yetişkinlerde ölüm oranını %20 azalttı iddiası doğrulanmadı.'],
    ['5 başka çalışmadan aktarma', 'remote work increased productivity by 13% in call centres.', 'Bloom et al. (2015) reported that remote work increased productivity by 13% in call centres.'],
    ['5b TR aktarma', 'uzaktan çalışma çağrı merkezlerinde verimliliği %13 artırdı.', 'Bloom ve arkadaşlarına göre uzaktan çalışma çağrı merkezlerinde verimliliği %13 artırdı.'],
    ['6 hipotez', 'higher temperatures increase the reaction rate of enzyme X.', 'We hypothesise that higher temperatures increase the reaction rate of enzyme X.'],
    ['7 sonradan çürütülme', 'the vaccine caused autism in a small group of children.', 'A 1998 paper claimed the vaccine caused autism in a small group of children. This claim was later retracted and refuted.'],
    ['8 özel koşul', 'the battery retains 90% of its capacity after 1000 cycles.', 'Under laboratory conditions at 25 °C, the battery retains 90% of its capacity after 1000 cycles.'],
  ];
  const kac = yok.filter(([ad, m, p]) => tam(m, p)).map(([ad, m, p]) => ad + ': ' + JSON.stringify(R3_BIR(m, p))); assert.deepEqual(kac, []);
});
test('R3-S6-M mutasyon: bağlam bekçisi kaldırılırsa aktarma/hipotez/koşul satırları yeniden onaysız tam olur (R3-S6 yakalar)', () => {
  const fab = fabKur({ b53: B53.replace('var bglm = onBireBaglam(', 'var bglm = function () { return true; }(') });
  for (const [m, p] of [['remote work increased productivity by 13% in call centres.', 'Bloom et al. (2015) reported that remote work increased productivity by 13% in call centres.'],
    ['the battery retains 90% of its capacity after 1000 cycles.', 'Under laboratory conditions at 25 °C, the battery retains 90% of its capacity after 1000 cycles.']]) {
    const F = kur({ deck: deste(['x', m + ' [1]'], [kay('https://www.r3.org/1', [p])]), fab }); const reg = F.kyKayit(F.deck), d = F.onKaynakDestek(m, Object.keys(reg)[0], reg); assert.ok(d && d.tam, 'mutasyon ısırmadı: ' + JSON.stringify(d)); }
});


/* #95-R4 B01-A (Codex final denetimi): tam destek iddianın kapsamına (topluluk/örneklem, koşul, varlık, ölçü, dönem, olumsuzluk) ve sonucun
   DURUMUNA (geri çekildi / tekrarlanamadı) çevre cümlelerle birlikte uyar. Geçersiz durumlu parça hiçbir yolda kanıt değildir (aday bile değil). */
test('R4-B01b kabul tablosu (onKaynakDestek): dar kapsam → yalnız aday; geri çekilmiş/tekrarlanamamış (aynı dil ve dil aşırı) → kanıt yok; Sudan, olay/ölçü/yıl, koşul, olumsuzluk → tam yok; doğrudan → tam', () => {
  const M = 'The treatment reduced mortality by 20% in 2023.', d = (m, p) => R3_BIR(m, p);
  const aday = [['hastanede yatanlar', 'Among hospitalized patients, the treatment reduced mortality by 20% in 2023.'], ['önceki cümle kapsamı', 'The trial enrolled only hospitalized patients. The treatment reduced mortality by 20% in 2023.'],
    ['yalnız farelerde', 'Only in mice, the treatment reduced mortality by 20% in 2023.'], ['TR alt grup', 'Yalnız yaşlı hastalarda tedavi 2023 yılında ölüm oranını %20 azalttı.']];
  const trM = 'Tedavi 2023 yılında ölüm oranını %20 azalttı.';
  assert.deepEqual(aday.filter(([ad, p], i) => { const x = d(i === 3 ? trM : M, p); return !x || x.tam; }).map((z) => z[0]), [], 'dar kapsam: aday var, tam yok');
  const gecersiz = [['geri çekildi', M + ' The authors withdrew this result.'], ['tekrarlanamadı', M + ' This result did not replicate.'], ['aynı cümlede çürütüldü', 'The claim that the treatment reduced mortality by 20% in 2023 was later refuted.'],
    ['ileriyi gösteren önceki cümle', 'The following finding was later retracted by the journal. ' + M], ['TR geri çekildi', 'Tedavi 2023 yılında ölüm oranını %20 azalttı. Bu sonuç daha sonra geri çekildi.']];
  assert.deepEqual(gecersiz.map(([ad, p], i) => [ad, d(i === 4 ? trM : M, p)]).filter(([, x]) => x).map(([ad, x]) => ad + ': ' + JSON.stringify(x)), [], 'geçersiz durum: kanıt yok');
  /* dil aşırı yol (TR satır ↔ EN parça): geri çekilmiş parça aday değil; aynı parça geri çekme cümlesi olmadan onaylı aday */
  const trV = 'Vasari 1550 yılında Sanatçıların Hayatları eserini yayımladı.', enV = 'Giorgio Vasari published the Lives of the Artists in 1550.';
  const dv = d(trV, enV); assert.ok(dv && dv.tam === false && dv.dil === 1, 'dil aşırı aday: ' + JSON.stringify(dv));
  assert.equal(d(trV, enV + ' The publication was later withdrawn and retracted.'), null, 'dil aşırı geri çekilmiş parça aday değil');
  /* ilgisiz önceki geri çekme cümlesi (ileriyi göstermiyor) desteği bozmaz */
  const ilgisiz = d(M, 'An unrelated 2019 paper on dosing was retracted. ' + M); assert.ok(ilgisiz && ilgisiz.tam, 'ilgisiz önceki cümle: ' + JSON.stringify(ilgisiz));
  const tamYok = [['Sudan / South Sudan', 'Sudan’s inflation rate was 77% in 2023.', 'South Sudan’s inflation rate was 77% in 2023.'],
    ['başka olay', 'In 1550 Vasari published the Lives of the Artists.', 'In 1550 Julius III was elected pope after a long conclave.'],
    ['başka ölçü', 'The treatment reduced mortality by 20% in 2023.', 'The treatment reduced hospital costs by 20% in 2023.'],
    ['başka yıl', 'The treatment reduced mortality by 20% in 2023.', 'The treatment reduced mortality by 20% in 2019.'],
    ['koşul', 'The battery retains 90% of its capacity after 1000 cycles.', 'Under laboratory conditions at 25 °C, the battery retains 90% of its capacity after 1000 cycles.'],
    ['olumsuzluk', 'The treatment reduced mortality by 20% in 2023.', 'The treatment did not reduce mortality by 20% in 2023.'],
    ['hipotez', 'Higher temperatures increase the reaction rate of enzyme X by 15%.', 'We hypothesise that higher temperatures increase the reaction rate of enzyme X by 15%.']];
  assert.deepEqual(tamYok.filter(([, m, p]) => { const x = d(m, p); return x && x.tam; }).map((z) => z[0]), [], 'tam destek yok');
  for (const [m, p] of [[M, M], [M, M + ' Costs were reviewed separately.'], ['Among hospitalized patients, the treatment reduced mortality by 20% in 2023.', 'Among hospitalized patients, the treatment reduced mortality by 20% in 2023.']]) {
    const x = d(m, p); assert.ok(x && x.tam, 'doğrudan destek tam: ' + p); }
});
test('R4-B01b-M mutasyon: durum süzgeci kaldırılırsa geri çekilmiş sonuç yeniden kanıt olur; kapsam bekçisi kaldırılırsa hastanede yatanlar tam olur', () => {
  const k1 = "    kn = kn.filter(function (x) { var pp = P.filter(function (z) { return z.pid === x.pid; })[0]; return !(pp && onDurumGecersiz(m, pp.metin)); });", k2 = "    if (onKapsamDar(m, C, bi)) return false;\n";
  [k1, k2].forEach((k) => assert.equal(B53.split(k).length, 2, 'mutasyon yeri: ' + k.slice(0, 40)));
  const M = 'The treatment reduced mortality by 20% in 2023.';
  const R = (fab, p) => { const F = kur({ deck: deste(['x', M + ' [1]'], [kay('https://www.r3.org/1', [p])]), fab }); const reg = F.kyKayit(F.deck); return F.onKaynakDestek(M, Object.keys(reg)[0], reg); };
  const a = R(fabKur({ b53: B53.replace(k1, '') }), M + ' The authors withdrew this result.'); assert.ok(a, 'durum mutasyonu ısırmadı');
  const b = R(fabKur({ b53: B53.replace(k2, '') }), 'Among hospitalized patients, the treatment reduced mortality by 20% in 2023.'); assert.ok(b && b.tam, 'kapsam mutasyonu ısırmadı: ' + JSON.stringify(b));
});

summary();
