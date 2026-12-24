/* ==========================================================================
   ACADEX — #93 KALAN (K5): ACADIA PANELİ DURUMU · SAYIM · SARI İŞARET · EN DİZGİLERİ · PAYLAŞIM (tests/sunum-93-durum.js)

   NEDEN VAR (07.12.2026): #93 raporunun §14 açık maddelerinden beşi sondalarla yeniden üretildi; düzeltmeler js/acadex-ink.js ve js/i18n-en.js
   içinde "#93 kalan" işaretlidir. Her madde için (1) hatayı üreten girdi düzeltilmiş davranışı verir, (2) karşı örnek eski doğru davranışı korur,
   (3) düzeltme metni bellekteki kopyada geri alınınca aynı test düşer (mutasyon, "-M").
     K5-1  onModel sunucunun içerik reddi gerekçesini (onDogrula → {durum:'yanit', neden}) düşürüyordu: boş/aynı/1500+ harflik öneri kartta
           "yanıt geçersizdi" diye görünüyor, asıl gerekçe ("Önerilen metin boş, aynı ya da çok uzun.") hiç yazılmıyordu. Şimdi gerekçe
           ON_RED_TR adına eşlenir (adres → url); 'olgu' ve biçim hataları (json/bos/alan) gerekçe uydurmaz. GERÇEK Deno.serve + taklit Groq.
     K5-2  (D08) imAra: arama adayı aynı zamanda model işiyken kanit_ara hizmet hatası (anahtar yok, Tavily 503/429, zaman aşımı, işlev 503)
           sessizce yutuluyordu. Şimdi önizleme ve sonuç kartı [data-im-arahata="<durum>"] "web araması yapılamadı" der; sayım ve içerik kararı
           değişmez, "çözüldü" sayılmaz. Bitişik kusur: sunucunun 'bulunamadi'sı (arama koştu, aday yok) hizmet hatası sayılıyordu; artık içerik
           sonucu (onaylı 'kaldır' ya da elle), tek bulgu yolundaki ON_ARA_TR.bulunamadi ile aynı. Zincir: GERÇEK sunucu kanitAraIsle (taklit
           Tavily) → gerçek onKanitAra → gerçek imAra → gerçek önizleme/sonuç satırları → gerçek imOzet.
     K5-3  Uygulama sonrası özet: başka işin kaldırdığı 'elle' bulgu (birleştirmeyle düşen SLIDE_COUNT_OVER) yeniden denetimden (r.sonra) sayılır:
           "çözüldü"; gerçekten duran bulgu "çözülemedi". Ürün değişikliği YOK (canlı yol zaten doğru; rapor §14 cümlesi bayattı); gerileme kilidi.
     K5-4  Düzenleme görünümündeki sarı işaret (elInner → uyIsaret) satırın GÜNCEL kanıt sonucuyla QA'nın UNVERIFIED_NUMBERS süzgeciyle aynı
           kuralla (idSatirDestek) uzlaşır: yeni uyCiz. Yalnız çizim (e.warn silinmez, deste değişmez). Analist tasarımındaki "r.kontrol
           taşıyan iddia" ön koşulu ALINMADI: #86 otomatik kontrol sonucu bellekte (idOto) durur, r.kontrol'e yazılmaz; o koşulla QA bulguyu
           düşürürken çizim sarı kalıyordu (K5-4-M3 bunu gösterir).
     K5-5  #93'ün görünür TR dizgileri İngilizce arayüzde GERÇEK çeviri yolundan geçer (acadex-i18n.js look + i18n-en.js + dosya içi sözlük
           işlevleri koşturularak). Tek eksik: plan penceresindeki sayılı formül satırı ("2 asetata başlığın vaat ettiği formül eklendi …"):
           anahtar {#}'siz yazılmıştı; {#}'li anahtar eklendi (eskisi tests/sunum-93-kurgu.js S2 için kalır).
     K5-6  #93 alanları (puanIz, vaat, guvW, plan, gundem, iddia/kontrol, butunluk, imRapor) paylaşım görüntüsüne (snapKur → elHTML(e,false)),
           PPTX'e (exportPptx) ve ölçüm anahtarlarına (deckKey, kaliteGovde, gorselAnahtar) girmez. BİLİNEN AÇIK (önceden var, SQL kararı
           kullanıcıda): inceleme bağlantısı not gizliyken review_open yalnız 'notes'u siler, asetatın guvW {yer:'not', metin} girdisi
           (konuşmacı notundan ≤300 harflik cümle) inceleyiciye gider. Bu dosya onu GEÇTİ saymaz; sonda "BİLİNEN AÇIK" satırı basar.
   Senaryo kimlikleri: K5-<n>[harf]; "-M" mutasyon.

   NE SINAMAZ: canlı Groq/Gemini/Tavily ve gerçek Supabase yok (taklit sağlayıcı yanıtları; Deno.serve gerçek kod). Chrome yok: K5-2'nin
   tarayıcıdaki D08 akışı tests/sunum-93-uctan.js'te (gözlem yorumu güncellendi; iddiaları değişmedi). Çeviri sınaması dizgilerin sözlükten
   geçtiğini kanıtlar, İngilizcenin kalitesini kanıtlamaz. review_open sızıntısı SQL ister; bu fazda göç yazılmadı.
   Çalıştırma:  node tests/sunum-93-durum.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const ts = require('typescript');
const vm = require('vm');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();

const ink = readSource('js/acadex-ink.js').replace('var UY_CIZ = false;', 'var UY_CIZ = true;');      /* MASTER V3 F1-02: üretimde işaret çizilmez; K5-4 işaret KARAR mantığını sınar */
const EN = readSource('js/i18n-en.js');
const I18N = readSource('js/acadex-i18n.js');
const SRV_K = readSource('supabase/functions/sunum-research/index.ts');
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'dilim yok: ' + a.slice(0, 60)); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'dilim sonu yok: ' + b.slice(0, 60)); return src.slice(i, j); };
const satir = (src, bas) => { const m = src.match(new RegExp(bas.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^\\n]+')); assert.ok(m, 'satır yok: ' + bas); return m[0]; };
const degis = (src, M) => { M.forEach(([a, b]) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde olmalı: ' + a.slice(0, 70)); src = src.replace(a, () => b); }); return src; };
const kopya = (x) => JSON.parse(JSON.stringify(x));
const TRH = /[çğıöşüÇĞİÖŞÜ]/;
const obje = (src, ad) => { const m = src.match(new RegExp('\\n  var ' + ad + ' = (\\{[\\s\\S]*?\\});\\n')); assert.ok(m, 'sözlük yok: ' + ad); return new Function('return ' + m[1])(); };

/* dış ağ: testin hiçbir yolu gerçek fetch'e ulaşmamalı (sunucu düzeneği kendi taklit fetch'ini alır) */
let AG = 0; global.fetch = () => { AG++; return Promise.reject(new Error('ağ yok')); };

const arr = (x) => (Array.isArray(x) ? x : []);
const txt = (x) => String(x == null ? '' : x).trim();
const X = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ================= sunucu: gerçek Deno.serve + taklit sağlayıcılar (tests/sunum-93-onarim.js ile aynı kurulum; Tavily kolu eklendi) ================= */
const derle = (src) => ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import [^\n]+\n/m, '');
const SRV = derle(SRV_K);
const zincir = (ayar) => { const q = new Proxy(function () {}, { get: (t, p) => (p === 'then' ? (a) => a({ data: null, error: null }) : p === 'maybeSingle' || p === 'single' ? async () => ({ data: ayar ? { value: ayar } : null, error: null }) : () => q) }); return q; };
const gq = (metin) => ({ ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: metin } }], usage: { total_tokens: 10 } }), json: async () => ({ choices: [{ message: { content: metin } }] }) });
const hataY = (st) => ({ ok: false, status: st, text: async () => '{}', json: async () => ({}), headers: { get: () => null } });
const tvY = (sonuclar) => ({ ok: true, status: 200, text: async () => JSON.stringify({ results: sonuclar }), json: async () => ({ results: sonuclar }) });
const kos = async (govde, o) => {
  o = o || {}; const say = { gemini: 0, groq: 0, tavily: 0, diger: 0 };
  const ENV = Object.assign({ GROQ_API_KEY: 'test-anahtar', TAVILY_API_KEY: 'test-tavily', SUPABASE_SERVICE_ROLE_KEY: 'test-gizli', GEMINI_API_KEY: 'test-gemini' }, o.env || {});
  const isler = (us) => { try { const j = JSON.parse(us); return j.jobs || j; } catch (e) { return null; } };
  const f = async (url, init) => { url = String(url);
    if (/generativelanguage/.test(url)) { say.gemini++; const g = JSON.parse(init.body), us = g.contents[0].parts.map((p) => p.text || '').join(''); return o.gemini ? o.gemini(isler(us)) : hataY(503); }
    if (/api\.groq\.com/.test(url)) { say.groq++; const g = JSON.parse(init.body), us = g.messages[1].content; return o.groq ? o.groq(isler(us)) : hataY(500); }
    if (/api\.tavily\.com/.test(url)) { say.tavily++; return o.tavily ? o.tavily(JSON.parse(init.body)) : hataY(503); }
    say.diger++; return hataY(404); };
  let h = null; const Deno = { serve: (x) => { h = x; }, env: { get: (x) => ENV[x] || '' } };
  new Function('createClient', 'Deno', 'fetch', o.kaynak || SRV)(() => ({ auth: { getUser: async () => ({ data: { user: { id: 'u-ok', is_anonymous: false } }, error: null }) }, from: () => zincir(o.ayar), rpc: () => zincir() }), Deno, f);
  const lg = console.log, w = console.warn, e = console.error; console.log = () => {}; console.error = () => {}; console.warn = () => {};
  try { const x = await h(new Request('http://yerel/sunum-research', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ok' }, body: JSON.stringify(govde) }));
    return { status: x.status, j: await x.json(), say }; } finally { console.log = lg; console.warn = w; console.error = e; }
};
const idHashF = new Function(SRV_K.match(/const idHash = [^\n]+/)[0].replace(/: string/g, '').replace('const idHash =', 'return'))();

/* ====================================================================== K5-1: ret gerekçesi (onModel) ====================================================================== */
const M1 = 'Bu madde aslında gereğinden uzun yazılmış bir açıklama cümlesidir ve kısaltılabilir.';
const ONR = (j, yeni) => ({ issue_code: j.issue.code, proposal_type: 'wording_only', targets: [{ element_id: j.targets[0].element_id, expected_text_hash: j.targets[0].hash, replacement_text: yeni }], evidence: [], preserved_facts: [], added_facts: [], reason: 'Kısa gerekçe.', limitations: [] });
const K1_GOVDE = { action: 'icerik_onar', v: 1, dil: 'tr', kod: 'LONG_BULLETS', neden: 'uzun', baslik: 'Başlık', hedefler: [{ element_id: 'e1', hash: idHashF(M1), metin: M1 }], baglam: [], parcalar: [] };
/* gerçek onModel (+ onCagir/onCikarsiz) ve gerçek ON_RED_TR/ON_HATA_TR; istek kurucusu ve şema/denetim bu sınamanın konusu değil (taklit) */
const onKur = (src, srvYanit) => new Function('srvYanit', 'var ON_MS = 1000, fn = function () { return Promise.resolve(srvYanit); }; var onIstek = function () { return { sigar: true, govde: { action: "icerik_onar" } }; }, onSema = function () { return null; }, onDenetle = function () { return null; };\n'
  + cut(src, '  var ON_RED_TR = {', '  var ON_TUR_TR = ') + cut(src, '  var onModel = function (T, d, cagir) {', '  /* tazelik: asetat/öğe kimliği') + '; return { onModel: onModel, ON_RED_TR: ON_RED_TR, ON_HATA_TR: ON_HATA_TR };')(srvYanit);
const KART = (() => { const L = ink.split('\n'), i = L.findIndex((l) => l.startsWith("    if (du === 'failed') return h + ")); assert.ok(i > 0, 'başarısız kart satırı'); return L[i]; })();
const kart = (F, S) => new Function('X', 'ON_HATA_TR', 'ON_RED_TR', 'S', 'var h = "";\n' + KART.replace(/ \+\s*$/, ';').replace("    if (du === 'failed') return h + ", 'return '))(X, F.ON_HATA_TR, F.ON_RED_TR, S);
const srvRed = async (yeni) => (await kos(K1_GOVDE, { ayar: { acik: true }, groq: (u) => gq(typeof yeni === 'function' ? yeni(u) : JSON.stringify(ONR(u, yeni))) })).j;
const SN_BEK = [['adres', 'url'], ['atif', 'atif'], ['sayi', 'sayi'], ['olumsuz', 'olumsuz'], ['anlamlilik', 'anlamlilik'], ['kanit', 'kanit'], ['tur', 'tur'], ['etkisiz', 'etkisiz'], ['hedef', 'hedef'], ['metin', 'metin'], ['bosmetin', 'bosmetin'], ['aynimetin', 'aynimetin'], ['uzunmetin', 'uzunmetin'],
  ['atifdus', 'atifdus'], ['birim', 'birim'], ['cumle', 'cumle'], ['dolgu', 'dolgu'],      /* FINAL: MIB-02 sunucu kodları ret kartına taşınır (önce SN0'da yoktu, kart genel ileti gösteriyordu) */
  ['olgu', undefined], ['json', undefined], ['bos', undefined], ['alan', undefined], ['parca', undefined], ['x<y>', undefined], ['__proto__', undefined], ['toString', undefined]];

test('K5-1 sunucunun içerik reddi gerekçesi kaybolmaz: boş/aynı/1600 harflik öneri (GERÇEK sunucu: neden metin) karta "Önerilen metin boş, aynı ya da çok uzun." diye yazılır; yeni adres → url gerekçesi; biçim hatası gerekçe uydurmaz', async () => {
  /* #95 D (X08, bilinçli sözleşme değişikliği): üç neden artık ayrı kod (aynimetin/bosmetin/uzunmetin); içerik reddi başlığı "güvenlik denetiminden geçmedi" */
  for (const [ad, yeni, kod, msg] of [['ayni', M1, 'aynimetin', 'Model metni değiştirmeden aynısını önerdi\\.'], ['bos', '   ', 'bosmetin', 'Model boş metin önerdi\\.'], ['uzun', 'x'.repeat(1600), 'uzunmetin', 'Önerilen metin izin verilen uzunluğu aşıyor\\.']]) {
    const y = await srvRed(yeni); assert.deepEqual([y.durum, y.neden], ['yanit', kod], ad + ': sunucu sözleşmesi ' + JSON.stringify(y));
    const F = onKur(ink, y), m = await F.onModel({}, {}, null); assert.deepEqual(m, { durum: 'yanit', neden: kod }, ad);
    assert.match(kart(F, { hata: m.durum, neden: m.neden }), new RegExp('<span>Öneri güvenlik denetiminden geçmedi; uygulanmadı\\.</span> <small>' + msg + '</small> <span>Sunum değişmedi\\.</span>'), ad + ': kart gerçek gerekçeyi söyler'); }
  assert.deepEqual(await onKur(ink, { v: 1, durum: 'yanit', neden: 'metin' }).onModel({}, {}, null), { durum: 'yanit', neden: 'metin' }, 'eski sunucunun ortak kodu tanınmaya devam eder');
  /* gerçek sunucu: yeni adres ekleyen öneri → 'adres' → istemcide 'url' */
  { const y = await srvRed(M1.replace('kısaltılabilir.', 'kısaltılabilir: https://ornek.org/x')); assert.deepEqual([y.durum, y.neden], ['yanit', 'adres']);
    const F = onKur(ink, y), m = await F.onModel({}, {}, null); assert.deepEqual(m, { durum: 'yanit', neden: 'url' });
    assert.match(kart(F, { hata: m.durum, neden: m.neden }), /<small>Önerilen metin yeni bağlantı ekliyor\.<\/small>/); }
  /* gerçek sunucu: okunamayan yanıt → 'json' → gerekçe yok, yalnız başlık */
  { const y = await srvRed(() => 'bu bir JSON değil'); assert.deepEqual([y.durum, y.neden], ['yanit', 'json']);
    const F = onKur(ink, y), m = await F.onModel({}, {}, null); assert.deepEqual(m, { durum: 'yanit' }, 'biçim hatası gerekçe taşımaz');
    const h = kart(F, { hata: m.durum, neden: m.neden }); assert.match(h, /geçersizdi/); assert.doesNotMatch(h, /<small>/, 'gerekçe uydurulmaz'); }
});
test('K5-1b eşleme tablosu: yalnız ON_RED_TR\'de karşılığı olan sunucu kodları (onDogrula) taşınır; olgu/json/bos/alan/tanınmayan/prototip adı taşınmaz; yanit dışı durumda (kota) gerekçe yok; her taşınan adın ON_RED_TR metni var', async () => {
  for (const [srv, bek] of SN_BEK) { const F = onKur(ink, { v: 1, durum: 'yanit', neden: srv }), m = await F.onModel({}, {}, null);
    assert.equal(m.neden, bek, srv); assert.equal(m.durum, 'yanit'); if (bek) assert.ok(typeof F.ON_RED_TR[bek] === 'string' && F.ON_RED_TR[bek].length > 5, 'metin: ' + bek); else assert.ok(!('neden' in m), srv + ': anahtar hiç yazılmaz'); }
  for (const du of ['kota', 'sinir', 'zaman', 'gecersiz', 'sigmadi']) { const m = await onKur(ink, { v: 1, durum: du, neden: 'metin' }).onModel({}, {}, null); assert.deepEqual(m, { durum: du }, du); }
  assert.deepEqual(await onKur(ink, { v: 1, durum: 'garip', neden: 'metin' }).onModel({}, {}, null), { durum: 'hata' });
  /* sunucunun onDogrula kodları (kaynaktan) eşleme tablosunun kapsamındadır: yeni bir kod eklenirse burada görünür */
  const kodlar = [...new Set((cut(SRV_K, 'const onDogrula = ', 'const onDurum = ').match(/hata: "([a-z]+)"/g) || []).map((x) => x.slice(7, -1)))].sort();
  assert.deepEqual(kodlar, ['adres', 'alan', 'anlamlilik', 'atif', 'atifdus', 'aynimetin', 'birim', 'bos', 'bosmetin', 'cumle', 'dolgu', 'etkisiz', 'hedef', 'json', 'kanit', 'metin', 'olgu', 'olumsuz', 'sayi', 'tur', 'uzunmetin'], 'sunucu kod listesi değişti: eşlemeyi gözden geçir');      /* #95 D: metin üçe ayrıldı */
  kodlar.forEach((k) => assert.ok(SN_BEK.some(([s]) => s === k), 'tabloda yok: ' + k));
  assert.match(ink, /onModel\(S\.T, deck\)\.then\(function \(r\) \{[^\n]*S\.hata = r\.durum; S\.neden = r\.neden;/, 'tıklama işleyicisi gerekçeyi karta taşır');
});
test('K5-1-M mutasyon: gerekçe yine düşürülürse (eski satır) kart yalnız "yanıt geçersizdi" der (K5-1 yakalar)', async () => {
  const i = ink.indexOf("      if (y.durum !== 'tamam') { var du0 = "), j = ink.indexOf('\n', ink.indexOf('\n', ink.indexOf('\n', i) + 1) + 1) + 1; assert.ok(i > 0 && j > i, 'düzeltme satırları');
  const boz = ink.slice(0, i) + "      if (y.durum !== 'tamam') return { durum: ['kota', 'sinir', 'zaman', 'gecersiz', 'sigmadi', 'yanit'].indexOf(y.durum) >= 0 ? y.durum : 'hata' };\n" + ink.slice(j);
  const F = onKur(boz, { v: 1, durum: 'yanit', neden: 'metin' }), m = await F.onModel({}, {}, null); assert.equal(m.neden, undefined);
  assert.doesNotMatch(kart(F, { hata: m.durum, neden: m.neden }), /Önerilen metin boş/);
});

/* ====================================================================== K5-2: arama hizmeti hatası (imAra) ====================================================================== */
/* gerçek onKanitAra + yardımcıları, gerçek imAra, gerçek imOzet, gerçek önizleme dönüşü (tkrV + return) ve gerçek sonuç kartı dalı */
const araKur = (src) => {
  const L = src.split('\n'), i = L.findIndex((l) => l.startsWith("    return '<div class=\"im-pv\" data-im-pv>' + imOzet(P, null)")); assert.ok(i > 0, 'önizleme dönüşü');
  const PV = L[i - 1] + '\n' + L[i] + '\n' + L[i + 1]; assert.match(L[i - 1], /^    var tkrV = /);
  const SN = cut(src, "    if (S.durum === 'sonuc') return '<div class=\"im-pv\" data-im-sonuc>'", '    var sat = [], reg = kyKayit(d);');
  const KOD = [satir(src, '  var onDil = function'), satir(src, '  var onEl = function'), satir(src, '  var onHedefSatir = function'), satir(src, '  var ON_ATIF = '), satir(src, '  var onSatirAtifsiz = function'),
    cut(src, '  var onKanitAra = function (T, d, cagir) {', '  var onYerel = function (T, d) {'), cut(src, '  var imAra = function (P, d, cagir) {', '  var imAraBirak = function'),
    cut(src, '  var imOzet = function (P, r) {', '  var IM_IS_TR = '), '  var IM_MDURUM_TR = ' + JSON.stringify(obje(src, 'IM_MDURUM_TR')) + ', IM_RED_TR = ' + JSON.stringify(obje(src, 'IM_RED_TR')) + ';',
    satir(src, '  var imMDurum = function'), cut(src, '  var IM_ARA_NEDEN = ', '  var imDug = function')].join('\n');      /* #95 H: arama hatasının görünür nedeni */
  return new Function('arr', 'X', 'deck', 'IM_SINIR', 'IM_KALDIR_SAY', KOD + `
    var fn = null, imBasarisiz = {}, undoS = [], KY_BOY = 300, pqT = function (a) { return a; }, imImza = function (d, x) { return x.id; };
    var onHedef = function (x, d) { return { elId: 'e1', metinHash: 'h1', as: 0, satir: 0 }; };
    var imKaldir = function (d, x) { IM_KALDIR_SAY.n++; return { tur: 'yerel', x: x, onay: 1, kaldir: 1 }; };
    var imDug = function (a, b) { return '<button ' + a + '>' + b + '</button>'; }, imAtlanan = function () { return ''; };
    var pv = function (P, S) { var sat = [], uyg = 0;\n` + PV + `\n};
    var sonuc = function (S) {\n` + SN + `};
    return { imAra: imAra, pv: pv, sonuc: sonuc, imOzet: imOzet };`);
};
const ARA = araKur(ink);
const IDDIA = 'Türkiye’de kurulu güneş gücü 27 GW oldu.';
const araDeste = () => ({ id: 'd1', lang: 'tr', title: 'Güneş enerjisi', kaynaklar: [{ sid: 'w1', tur: 'web', url: 'https://ornek.org/a' }], slides: [{ id: 's1', els: [{ id: 'e1', type: 'ul', text: IDDIA + ' [1]\nİkinci madde burada.\nÜçüncü madde burada.' }] }] });
/* istemci fn'i gibi: işlev HTTP 2xx değilse (işlev çöktü / 503) reddeder, değilse zarfı döner. Sunucu GERÇEK kanitAraIsle */
const cagirSrv = (o, say) => async (ad, govde) => { say.n++; say.g.push(govde.action); const r = await kos(govde, o); if (r.status !== 200) throw new Error('Edge Function returned a non-2xx status code'); return r.j; };
const cagirZarf = (zarf, say) => async (ad, govde) => { say.n++; say.g.push(govde.action); if (zarf instanceof Error) throw zarf; return zarf; };
const KAYNAK_BOS = [{ url: 'https://baska.org/x', title: 'Başka', content: 'Güneş enerjisi yatırımları bu yıl hızlandı; kapasite artışı sürüyor.' }];
/* [ad, cagir kurucusu, onKanitAra'nın döndüğü durum] — hizmet hataları */
const HIZMET = [
  ['anahtar yok (sunucu)', (s) => cagirSrv({ env: { TAVILY_API_KEY: '' } }, s), 'anahtar'],
  ['Tavily 503 (sunucu)', (s) => cagirSrv({ tavily: () => hataY(503) }, s), 'hata'],
  ['Tavily 429 (sunucu)', (s) => cagirSrv({ tavily: () => hataY(429) }, s), 'kota'],
  ['Tavily zaman aşımı (sunucu)', (s) => cagirSrv({ tavily: () => { const e = new Error('abort'); e.name = 'AbortError'; throw e; } }, s), 'zaman'],
  ['işlev 503 (istemci fn reddi)', (s) => cagirZarf(new Error('Edge Function returned a non-2xx status code'), s), 'hata'],
  ['sıklık sınırı (zarf)', (s) => cagirZarf({ v: 1, durum: 'sinir', adaylar: [] }, s), 'sinir']];
const araKos = async (F, cagirK, modelIs, d) => {
  const say = { n: 0, g: [] }, D = d || araDeste(), x = { id: 'UNVERIFIED_NUMBERS', code: 'UNVERIFIED_NUMBERS', severity: 'warning' }, T = { as: 0, elId: 'e1', satir: 0, metinHash: 'h1' }, mj = { tur: 'model', x, T };
  const P = { top: 1, liste: [{ id: x.id, k: 'UNVERIFIED_NUMBERS@s1', pri: 'orta', olc: 0 }], ara: [{ x, T, m: modelIs ? mj : undefined }], model: modelIs ? [mj] : [], oto: [], elle: [] };
  const KS = { n: 0 }, Z = F(arr, X, D, { ara: 2 }, KS); await Z.imAra(P, D, cagirK(say));
  return { P, say, KS, Z, pv: Z.pv(P, { mdurum: 'tamam' }), sonuc: (sonra) => Z.sonuc({ durum: 'sonuc', Pz: P, mdurum: 'tamam', r: { yapilan: [], atlanan: 0, servis: 0, sonra: sonra.map((k) => ({ k })) } }) };
};
const sayi = (h, k) => { const m = new RegExp('data-' + k + '="(\\d+)"').exec(h); assert.ok(m, 'data-' + k + ' yok'); return +m[1]; };

test('K5-2 (D08) arama adayı model işiyken kanit_ara hizmeti yoksa önizleme ve sonuç kartı "web araması yapılamadı" der (gerçek durum özniteliğiyle); model işi durur, içerik kararı yok, "yeniden denenebilir" ve "çözüldü" sayımı değişmez', async () => {
  for (const [ad, ck, du] of HIZMET) {
    const r = await araKos(ARA, ck, true);
    assert.equal(r.say.n, 1, ad + ': tek istek, yeniden deneme yok'); assert.deepEqual(r.say.g, ['kanit_ara']);
    assert.equal(r.P.araHata, 1, ad + ': hata kaydı'); assert.equal(r.P.araDurum, du, ad); assert.equal(r.P.araServis || 0, 0, ad + ': yeniden denenebilir sayacı şişmez'); assert.deepEqual(r.P.araServisX || [], [], ad);
    assert.equal(r.P.model.length, 1, ad + ': model işi duruyor'); assert.equal(r.P.oto.length + r.P.elle.length, 0, ad + ': içerik kararı yok'); assert.equal(r.KS.n, 0, ad + ': kaldırma önerilmez');
    assert.ok(new RegExp('<span data-im-arahata="' + du + '">web araması yapılamadı \\([^)<]{3,}\\)</span>').test(r.pv), ad + ': önizleme (#95 H: neden görünür) ' + r.pv.slice(0, 300));
    assert.doesNotMatch(r.pv, /data-im-yeniden/, ad + ': model işi beklerken "yeniden dene" kendiliğinden çıkmaz');
    assert.deepEqual([sayi(r.pv, 'coz'), sayi(r.pv, 'tekrar')], [0, 0], ad + ': önizleme sayımı');
    const s1 = r.sonuc(['UNVERIFIED_NUMBERS@s1']); assert.ok(new RegExp('<small data-im-arahata="' + du + '">web araması yapılamadı \\([^)<]{3,}\\)</small>').test(s1), ad + ': sonuç kartı');
    assert.equal(sayi(s1, 'coz'), 0, ad + ': bulgu duruyorsa "çözüldü" sayılmaz');
    /* model işi bulguyu gerçekten çözdüyse yeniden denetim "çözüldü" der; arama notu yine görünür (iki ayrı olgu) */
    const s2 = r.sonuc([]); assert.equal(sayi(s2, 'coz'), 1); assert.ok(s2.indexOf('data-im-arahata="' + du + '"') >= 0, ad + ': çözülse de arama durumu söylenir'); }
});
test('K5-2b karşı örnekler: model işi OLMAYAN adayda hizmet hatası eskisi gibi "yeniden denenebilir" + "yeniden dene"; sunucunun "bulunamadi"sı ve "desteklenmedi" içerik sonucudur (onaylı kaldır, hizmet notu yok); bayat aday da not yazmaz', async () => {
  for (const [ad, ck, du] of HIZMET) { const r = await araKos(ARA, ck, false);
    assert.equal(r.P.araServis, 1, ad); assert.deepEqual(r.P.araServisX, ['UNVERIFIED_NUMBERS'], ad); assert.equal(r.P.araHata || 0, 0, ad);
    assert.ok(r.pv.indexOf('data-im-arahata="' + du + '"') >= 0, ad); assert.match(r.pv, /data-im-yeniden/, ad); assert.equal(sayi(r.pv, 'tekrar'), 1, ad); }
  /* GERÇEK sunucu: Tavily yanıt verdi ama hiçbir sonuç iddianın sayısını taşımıyor → 'bulunamadi' */
  const BUL = (s) => cagirSrv({ tavily: () => tvY(KAYNAK_BOS) }, s), DST = (s) => cagirZarf({ v: 1, durum: 'tamam', adaylar: [] }, s);
  { const say = { n: 0, g: [] }; const y = await BUL(say)('sunum-research', { action: 'kanit_ara', v: 1, iddia: IDDIA, konu: 'Güneş', haric: [], dil: 'tr' }); assert.equal(y.durum, 'bulunamadi', 'sunucu sözleşmesi'); }
  for (const [ad, ck] of [['bulunamadi (gerçek sunucu)', BUL], ['desteklenmedi', DST]]) {
    const r = await araKos(ARA, ck, false);
    assert.equal(r.P.araServis || 0, 0, ad); assert.deepEqual(r.P.oto.map((p) => [p.tur, p.onay, !!p.kaldir]), [['yerel', 1, true]], ad + ': onaylı kaldır seçeneği'); assert.doesNotMatch(r.pv, /data-im-arahata/, ad); assert.doesNotMatch(r.pv, /data-im-yeniden/, ad);
    const m = await araKos(ARA, ck, true); assert.equal(m.P.araHata || 0, 0, ad + ' (model işi)'); assert.equal(m.P.model.length, 1); assert.doesNotMatch(m.pv, /data-im-arahata/, ad + ' (model işi)'); assert.doesNotMatch(m.sonuc(['UNVERIFIED_NUMBERS@s1']), /data-im-arahata/); }
  /* bayat: deste bu sırada değişti → istek yok, not yok */
  { const say0 = { n: 0, g: [] }; const D = araDeste(), x = { id: 'UNVERIFIED_NUMBERS', code: 'UNVERIFIED_NUMBERS' }, T = { as: 0, elId: 'e1', satir: 0, metinHash: 'h1' }, mj = { tur: 'model', x, T };
    const P = { top: 1, liste: [], ara: [{ x, T, m: mj }], model: [mj], oto: [], elle: [] }, Z = ARA(arr, X, araDeste(), { ara: 2 }, { n: 0 }); await Z.imAra(P, D, cagirZarf({ v: 1, durum: 'anahtar' }, say0));
    assert.equal(say0.n, 0, 'bayat adayda istek yok'); assert.equal(P.araHata || 0, 0); assert.doesNotMatch(Z.pv(P, { mdurum: 'tamam' }), /data-im-arahata/); }
});
test('K5-2-M mutasyonlar: (1) model işinde hata yine yutulursa, (2) önizleme koşulu eskiye dönerse, (3) sonuç kartı satırı silinirse not kaybolur; (4) "bulunamadi" yine hizmet hatası sayılırsa içerik sonucu "yeniden dene"ye döner (K5-2/K5-2b yakalar)', async () => {
  const ck = HIZMET[0][1];
  { const F = araKur(degis(ink, [["        if (a.m) { if (!icerik) { P.araHata = (P.araHata || 0) + 1; P.araDurum = a.sonuc; } return; }", '        if (a.m) return;']])), r = await araKos(F, ck, true);
    assert.equal(r.P.araHata, undefined); assert.doesNotMatch(r.pv, /data-im-arahata/); assert.doesNotMatch(r.sonuc(['UNVERIFIED_NUMBERS@s1']), /data-im-arahata/); }
  { const F = araKur(degis(ink, [["(P.araServis || P.araHata ? '<span data-im-arahata=\"' + X(P.araDurum || 'hata') + '\">web araması yapılamadı (' + imAraNeden(P.araDurum) + ')</span>; ' : '')", "(P.araServis ? '<span data-im-arahata>web araması yapılamadı</span>; ' : '')"]])), r = await araKos(F, ck, true);
    assert.equal(r.P.araHata, 1); assert.doesNotMatch(r.pv, /data-im-arahata/, 'önizleme notu kaybolur'); }
  { const F = araKur(degis(ink, [["      (S.Pz && (S.Pz.araServis || S.Pz.araHata) ? '<p><small data-im-arahata=\"' + X(S.Pz.araDurum || 'hata') + '\">web araması yapılamadı (' + imAraNeden(S.Pz.araDurum) + ')</small></p>' : '') +", '']])), r = await araKos(F, ck, true);
    assert.doesNotMatch(r.sonuc(['UNVERIFIED_NUMBERS@s1']), /data-im-arahata/, 'sonuç notu kaybolur'); }
  { const F = araKur(degis(ink, [['/^(desteklenmedi|bulunamadi|bayat|hedef)$/', '/^(desteklenmedi|bayat|hedef)$/']])), r = await araKos(F, (s) => cagirSrv({ tavily: () => tvY(KAYNAK_BOS) }, s), false);
    assert.equal(r.P.araServis, 1, 'eski: bulunamadi hizmet hatası'); assert.match(r.pv, /data-im-yeniden/); assert.equal(r.P.oto.length, 0); }
});

/* ====================================================================== K5-3: uygulama sonrası sayım (imOzet) ====================================================================== */
const ozetKur = (src) => new Function('arr', cut(src, '  var imOzet = function (P, r) {', '  var IM_IS_TR = ') + ';return imOzet;')(arr);
const OZ = ozetKur(ink);
const xb = (c, sv) => ({ id: c, code: c, severity: sv || 'warning' });
const plan3 = () => ({ top: 3, liste: [{ id: 'SLIDE_COUNT_OVER', k: 'SLIDE_COUNT_OVER@d', pri: 'orta', olc: 0 }, { id: 'THIN_SLIDE', k: 'THIN_SLIDE@s2', pri: 'orta', olc: 0 }, { id: 'SECTION_DROPPED', k: 'SECTION_DROPPED@d', pri: 'orta', olc: 0 }],
  elle: [xb('SLIDE_COUNT_OVER'), xb('SECTION_DROPPED')], oto: [{ tur: 'birlestir', x: xb('THIN_SLIDE') }], model: [], ara: [] });
const sonr = (sonra) => ({ yapilan: ['asetat 2 ile 3 birleştirildi'], sonra: sonra.map((k) => ({ k })), baskaCozdu: 0, bekleyen: 0, dogrulanamadi: 0, kismi: 0, izDg: [], izKs: [], izYap: ['THIN_SLIDE@s2'] });
test('K5-3 sayım yeniden denetimden: birleştirme THIN_SLIDE ile birlikte SLIDE_COUNT_OVER\'ı (elle) da kaldırınca ikisi "çözüldü", gerçekten duran SECTION_DROPPED "çözülemedi"; SCO duruyorsa "çözülemedi"; önizlemede yalnız hazır iş; toplam korunur', () => {
  let h = OZ(plan3(), sonr(['SECTION_DROPPED@d'])); assert.deepEqual([sayi(h, 'top'), sayi(h, 'coz'), sayi(h, 'kal'), sayi(h, 'simdi')], [3, 2, 1, 1]);
  assert.match(h, /2 çözüldü \(yeniden denetlendi\)/); assert.match(h, /1 çözülemedi \(elle düzeltilmeli\)/);
  h = OZ(plan3(), sonr(['SECTION_DROPPED@d', 'SLIDE_COUNT_OVER@d'])); assert.deepEqual([sayi(h, 'coz'), sayi(h, 'kal')], [1, 2], 'duran bulgu çözüldü sayılmaz');
  h = OZ(plan3(), null); assert.deepEqual([sayi(h, 'coz'), sayi(h, 'kal')], [1, 2], 'önizleme: yalnız hazır iş');
  /* "çözüldü" değişmezi: yeniden denetimde gerçekten kalkan bulgu sayısını aşmaz (her alt küme için) */
  const K = ['SLIDE_COUNT_OVER@d', 'THIN_SLIDE@s2', 'SECTION_DROPPED@d'];
  for (let m = 0; m < 8; m++) { const kal = K.filter((k, i) => m & (1 << i)), z = OZ(plan3(), sonr(kal)); assert.equal(sayi(z, 'coz'), 3 - kal.length, JSON.stringify(kal)); }
  /* ölçümden gelen bulgu (olc) kendisine iş uygulanmadan düştüyse çözülmüş sayılmaz (#93 §B6, değişmedi) */
  const P = plan3(); P.liste[0].olc = 1; h = OZ(P, sonr(['SECTION_DROPPED@d'])); assert.equal(sayi(h, 'coz'), 1); assert.match(h, /data-im-olcum/);
});
test('K5-3-M mutasyon: sayım eski çıkarma hesabına düşerse (r.sonra yok sayılır) başka işin kaldırdığı bulgu "çözülemedi" görünür (K5-3 yakalar)', () => {
  const F = ozetKur(degis(ink, [['    if (Array.isArray(P.liste) && (!r || Array.isArray(r.sonra))) {', '    if (Array.isArray(P.liste) && !r) {']]));
  assert.equal(sayi(F(plan3(), sonr(['SECTION_DROPPED@d'])), 'kal'), 2, 'eski hesap SCO\'yu çözülemedi sayar');
});

/* ====================================================================== K5-4: sarı işaret ↔ kanıt sonucu (elInner → uyCiz) ====================================================================== */
/* istemci düzeneği (tests/sunum-93-kanit.js ile aynı kurulum: #49 + #50 + #52 + #53 + gerçek QA dilimleri) + gerçek elInner; kaynak parametreli (mutasyon) */
const DECOR = { mark: 1, arrow: 1, rect: 1, ellipse: 1 };
const titleOf = new Function(cut(ink, '  var titleOf = function (s) {', '  var fitThumbs') + ';return titleOf;')();
const kunyeSahibi = new Function(satir(ink, '  var kunyeSahibi = function') + ';return kunyeSahibi;')();
const ICERIK = Function('return ' + cut(ink, '  var ICERIK = {', '\n  };\n').replace('  var ICERIK = ', '') + '\n}')();
const ADLAR = ['kyHash', 'kyNorm', 'kyKayit', 'iddiaKur', 'iddiaTazele', 'idKayit', 'idParcaSec', 'idOto', 'idSatirDestek', 'qaListe', 'elInner', 'idBekci', 'idKarar'];      /* #93 kalan-2: idBekci/idKarar (K5-4c) */
const FAB_ARG = ['arr', 'txt', 'titleOf', 'DECOR', 'kunyeSahibi', 'deck', 'fn', 'gqDil', 'X', 'window', 'ICERIK', 'TEK'];
const fabKur = (src) => {
  const KS = satir(src, '  var kaynakSatir = function');
  const KB = cut(src, '  /* ---------- #49 (Phase 8.1) KAYNAK KAYDI', '  /* ---------- #49 son ---------- */');
  const IB = cut(src, '  /* ---------- #50 (Phase 8.2)', '  /* ---------- #50 son ---------- */');
  const K52 = cut(src, '  /* ---------- #52 (Phase 8.3)', '  /* ---------- #52 son ---------- */');
  const B53 = cut(src, '  /* ---------- #53 (Phase 9)', '  /* ---------- #53 son ---------- */');
  const UYB = cut(src, '  /* #74-R2 (R2-03)', '  var elInner = function');
  const ELI = cut(src, '  var elInner = function (e, edit) {', '  var elHTML = function');
  const BVS = '  var bvSayilar = (function () {\n' + satir(src, '  var bvM = function') + '\n' + cut(src, '  var bvSayilar = function (t, kural) {', '  /* #90 §8: x bir aralığın ucuysa') + '\n  return bvSayilar; })();\n';
  const ATF = cut(src, '  var yaNums = function', '  var yaAtiflar = function') + cut(src, '  var imAtifDuzMetin = function', '  var imDevamDene = function');
  const QA = [UYB, satir(src, '  var qaKok = function'), cut(src, '  var qaAnlati = function', '  /* ---------- PHASE 6'), satir(src, '  var deckKey = function'), satir(src, '  var titleKey = function'),
    cut(src, '  var qaIcerik = function', '  var qaTeknik'), cut(src, '  var qaListe = function', '  /* onarılabilir mi'), cut(src, '  var qaHedef = function', '  var qaGeo')].join('\n');
  const STUB = `
  var undoS = [], redoS = [], qaSec = null, qaOn = null, qaSon = null, SAY = { hist: 0, render: 0, dirty: 0, kalite: 0, say: 0, mesaj: null };
  var paintHist = function () { SAY.hist++; }, renderAll = function () { SAY.render++; }, dirty = function () { SAY.dirty++; }, paintKalite = function () { SAY.kalite++; }, say = function (m) { SAY.say++; SAY.mesaj = m; };
  var snap = function () { return JSON.stringify({ slides: deck.slides, cur: deck.cur, title: deck.title }); };
  var qaTeknik = function (d) { return { durum: 'passed', bulgu: TEK(d) }; }, qaGorsel = function () { return { bulgu: [] }; }, qaGorunum = function () { return []; };
  var qaMetin = function (s, k) { return k; }, qaOneri = function () { return ''; }, qaOncelik = function (k, o) { return o === 'error' ? 'yuksek' : o === 'info' ? 'dusuk' : 'orta'; };
  var QA_KAYNAK = ['technical', 'content', 'visual'], QA_ONEM = { error: 3, warning: 2, info: 1 }, QA_PRI = ['kritik', 'yuksek', 'orta', 'dusuk'];
  var snapHazir = function () { return true; }, FMIN = { t: 1, h: 1, ul: 1 };
` + satir(src, '  var UY_IFADE_AD = ') + '\n' + satir(src, '  var numKey = function') + '\n' + satir(src, '  var uyarEs = function') + '\n' + cut(src, '  var edUyariTasi = function', '  /* yeni kesin/getiri');
  return new Function(...FAB_ARG, KS + KB + IB + K52 + B53 + QA + ELI + BVS + STUB + ATF + ';return {' + ADLAR.map((a) => a + ':' + a).join(',') + ', get deck() { return deck; } };');
};
const FAB = fabKur(ink);
/* INTEGRITY RECOVERY v3.1: #93 MEKANİZMA testleri (belgelenen sınır + mutasyon) v2 anlam-kayması katmanından ÖNCEKİ idKarar'ı sınar (katman izolasyonu: katman örtüşmesi mutantı öldürmeyi
   engeller, 'belgelenen sınır' ise v2'nin KASITLI olarak kapattığı yanlış-özne durumudur). Birleşik davranış (doğru iddia düşürülmez, yanlış özne bayraklanır): tests/sunum-v31-anlam-kaymasi.js */
const V2_SARMAL = "return typeof idKaymaUygula === 'function' ? idKaymaUygula(r, metin, sec) : r;";
assert.equal(ink.split(V2_SARMAL).length, 2, 'v2 sarmalayıcısı tek yerde');
const inkTemel = ink.replace(V2_SARMAL, 'return r;'), FABT = fabKur(inkTemel);

const sahteFn = () => { const f = () => { f.n++; return Promise.reject(new Error('ağ yok')); }; f.n = 0; return f; };
const kur = (d, fab) => (fab || FAB)(arr, txt, titleOf, DECOR, kunyeSahibi, d || { slides: [] }, sahteFn(), () => (d && d.lang) || 'tr', X, { AX_EN: { t: {} } }, ICERIK, () => []);
const F0 = kur(), H = F0.kyHash;
const kay = (url, ps) => { const sid = 'w' + H(url); return { sid, n: null, tur: 'web', url, baslik: 'Başlık ' + sid, site: new URL(url).hostname, tarih: '2024', erisim: '2026', apa: 'APA ' + sid, ref: null, kalite: { guvenilir: null, sendika: null }, parca: ps.map((m) => ({ pid: 'p' + H(sid + '|' + m), metin: m, yer: null, tur: 'pasaj' })) }; };
const deste = (satirlar, ks, o) => { o = o || {}; ks.forEach((k, i) => { k.n = i + 1; });
  const harita = {}; ks.forEach((k, j) => { harita[String(j + 1)] = { sid: k.sid, pids: k.parca.map((p) => p.pid) }; });
  const sl = { id: 's1', lay: 'list', notes: '', els: [{ id: 'h1', type: 'h', text: 'Veri özeti', x: 40, y: 30, w: 880, h: 60, size: 32 }, { id: 'u1', type: 'ul', text: satirlar.join('\n'), x: 40, y: 120, w: 520, h: 300, size: 20, font: 'Inter', color: '#222222' }] };
  const bag = o.bag || [];
  if (ks.length) F0.iddiaKur(sl, { k: 'list', t: sl.els[0].text, b: satirlar, pv: satirlar.map(() => [].concat(...bag.map((j) => ks[j - 1].parca.map((p, q) => ({ id: String(j), p: q, rol: 'aday' }))))) }, harita);
  return { id: 'd1', title: 'Deneme', lang: o.lang || 'tr', cur: 1, kaynaklar: ks, slides: [{ id: 's0', lay: 'list', notes: 'Giriş notu.', els: [{ id: 'h0', type: 'h', text: 'Giriş bölümü' }, { id: 'u0', type: 'ul', text: 'Bu sunum verileri birlikte ele alıyor.' }] }, sl,
    { id: 's2', lay: 'list', els: [{ id: 'h2', type: 'h', text: 'Sonuç bölümü' }, { id: 'u2', type: 'ul', text: 'Veriler düzenli aralıklarla güncellenmeli.' }] }] }; };
const uyar = (d, satirlar) => { const e = d.slides[1].els[1]; e.warn = satirlar.slice(); e.why = {}; satirlar.forEach((l) => { e.why[l] = 'Bu değer atıf yapılan parçada geçmiyor.'; }); return d; };
const iddiaOf = (F, e, l) => { const r = arr(e.iddia).filter((q) => q.h === F.kyHash(F.kyNorm(l)))[0]; assert.ok(r, 'iddia kaydı yok: ' + l); return r; };
const kontrolOf = (F, e, l, durum) => { const r = iddiaOf(F, e, l); return { r, k: F.idKayit(r, F.idParcaSec(r, F.kyKayit(F.deck)), { durum }, 'yerel', '') }; };
const kontrolYaz = (F, l, durum, e) => { const o = kontrolOf(F, e || F.deck.slides[1].els[1], l, durum); o.r.kontrol = o.k; return o.r; };
/* #86 otomatik kontrol: sonuç desteye değil belleğe (idOto: deste → {k: {cid → kontrol}}) yazılır */
const otoYaz = (F, l, durum) => { const o = kontrolOf(F, F.deck.slides[1].els[1], l, durum); F.idOto.set(F.deck, { h: 'test', k: { [o.r.cid]: Object.assign({}, o.k, { oto: 1 }) }, t: 0 }); return o.r; };
const isaret = (h, l) => { const m = new RegExp('<li( class="[^"]+")?[^>]*>' + X(l).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '</li>').exec(h); return m ? (m[1] || 'yok').replace(/ class=|"/g, '') : 'satır yok'; };
const qaSay = (F) => F.qaListe(F.deck).bulgu.filter((x) => x.code === 'UNVERIFIED_NUMBERS').length;
const N4 = 'Türkiye nüfusu 2023 yılında 85,3 milyon kişi oldu [1]', D4 = 'Göç hareketleri bölgeler arasında farklılaşıyor.';
const d4 = () => uyar(deste([N4, D4], [kay('https://www.tuik.gov.tr/a', ['Türkiye nüfusu 2023 yılında 85,3 milyon kişi oldu.'])], { bag: [1] }), [N4]);
/* idCumleKapsam karşı örneği (#93 denetim F2 kuralı): kontrol "destekleniyor" ama değer parçada BAŞKA konunun cümlesinde */
const G4 = 'Güneş enerjisi kurulu gücü 27 GW seviyesinde [1]';
const d4g = () => uyar(deste([G4, D4], [kay('https://ornek.org/g', ['Güneş enerjisi yatırımları hızlandı. Rüzgâr enerjisi kurulu gücü 27 GW seviyesinde.'])], { bag: [1] }), [G4]);

test('K5-4 düzenleme işareti GÜNCEL kanıt sonucuyla QA ile aynı kararı verir: "destekleniyor" (elle kontrol ya da #86 otomatik/bellek) → işaretsiz (uyarısız satırla birebir) ve bulgu yok; kontrol yok / doğrulanmadı / kısmi / çelişkili → işaret + bulgu; e.warn ve deste değişmez; sunum görünümü zaten işaretsiz', () => {
  for (const [durum, yol, bek] of [[null, '-', 'warn'], ['supported', 'elle', 'yok'], ['supported', 'oto', 'yok'], ['unverified', 'elle', 'warn'], ['partially_supported', 'elle', 'warn'], ['contradicted', 'elle', 'warn'], ['unverified', 'oto', 'warn']]) {
    const ad = String(durum) + '/' + yol, F = kur(d4()); if (durum) (yol === 'oto' ? otoYaz : kontrolYaz)(F, N4, durum);
    const once = JSON.stringify(F.deck), e = F.deck.slides[1].els[1], h = F.elInner(e, true);
    assert.equal(isaret(h, N4), bek, ad); assert.equal(qaSay(F), bek === 'warn' ? 1 : 0, ad + ': QA ile aynı karar');
    assert.equal(JSON.stringify(F.deck), once, ad + ': çizim desteye yazmaz'); assert.deepEqual(e.warn, [N4], ad + ': e.warn yerinde');
    assert.equal(isaret(F.elInner(e, false), N4), 'yok', ad + ': sunum/paylaşım görünümü işaretsiz');
    if (bek === 'yok') assert.ok(h.indexOf('<li>' + X(N4) + '</li>') >= 0, ad + ': uyarısız satırla birebir'); }
  assert.equal(isaret(kur(d4()).elInner(d4().slides[1].els[1], true), D4), 'yok', 'uyarısız satır hep işaretsiz');
});
test('K5-4b uzlaşma QA kuralının kendisidir: metni değişen satırda eski "destekli" sonuç işareti kaldırmaz; değer parçada başka konunun cümlesindeyse (idCumleKapsam) "destekli" kayıt işareti kaldırmaz; kaynak kaydı yoksa uzlaşma yok; \'t\' öğesi de uzlaşır', () => {
  { const F = kur(d4()); kontrolYaz(F, N4, 'supported'); const e = F.deck.slides[1].els[1], N2 = N4.replace('85,3', '95,3'); e.text = e.text.replace(N4, N2); e.warn = [N2]; e.why = { [N2]: 'x' }; F.iddiaTazele(F.deck.slides[1]);
    assert.equal(isaret(F.elInner(e, true), N2), 'warn', 'değişen metin'); assert.equal(qaSay(F), 1); }
  { const F = kur(d4g()); kontrolYaz(F, G4, 'supported'); assert.equal(isaret(F.elInner(F.deck.slides[1].els[1], true), G4), 'warn', 'yanlış konulu parça'); assert.equal(qaSay(F), 1, 'QA de bulguyu tutar'); }
  { const d = d4(); d.kaynaklar = []; const F = kur(d); assert.equal(isaret(F.elInner(F.deck.slides[1].els[1], true), N4), 'warn', 'kaynak kaydı yok'); assert.equal(qaSay(F), 1); }
  { const d = d4(), s = d.slides[1], t = { id: 't9', type: 't', text: N4, x: 40, y: 420, w: 400, h: 40, size: 18 }; s.els.push(t); t.warn = [N4]; t.why = { [N4]: 'Bu değer atıf yapılan parçada geçmiyor.' };
    t.iddia = JSON.parse(JSON.stringify(s.els[1].iddia)); const F = kur(d);
    assert.match(F.elInner(t, true), /^<span class="warn"/, "'t' öğesi: kontrol yokken işaretli"); kontrolYaz(F, N4, 'supported', t); assert.equal(F.elInner(t, true), X(N4), "'t' öğesi: destekli → işaretsiz metin"); }
});
test('K5-4-M mutasyonlar: (1) liste dalı, (2) \'t\' dalı yine yalnız uyGuven\'e bakarsa destekli satır sarı kalır; (3) analist tasarımındaki "r.kontrol taşıyan iddia" ön koşulu otomatik (bellekteki) sonucu görmez: QA bulguyu düşürür, çizim sarı kalır', () => {
  { const F = kur(d4(), fabKur(degis(ink, [["typeof uyCiz === 'function' ? uyCiz(e, l, wy, us) : uyGuven(l, wy, us)", 'uyGuven(l, wy, us)']]))); kontrolYaz(F, N4, 'supported');
    assert.equal(isaret(F.elInner(F.deck.slides[1].els[1], true), N4), 'warn'); assert.equal(qaSay(F), 0, 'QA ile çizim ayrışır (hata)'); }
  { const d = d4(), s = d.slides[1], t = { id: 't9', type: 't', text: N4 }; s.els.push(t); t.warn = [N4]; t.why = { [N4]: 'Bu değer atıf yapılan parçada geçmiyor.' }; t.iddia = JSON.parse(JSON.stringify(s.els[1].iddia));
    const F = kur(d, fabKur(degis(ink, [["typeof uyCiz === 'function' ? uyCiz(e, e.text, wy0, uyAsetat(e)) : uyGuven(e.text, wy0, uyAsetat(e))", 'uyGuven(e.text, wy0, uyAsetat(e))']]))); kontrolYaz(F, N4, 'supported', t);
    assert.match(F.elInner(t, true), /^<span class="warn"/); }
  { const F = kur(d4(), fabKur(degis(ink, [['arr(e && e.iddia).length && typeof idSatirDestek', 'arr(e && e.iddia).some(function (r) { return r && r.kontrol; }) && typeof idSatirDestek']]))); otoYaz(F, N4, 'supported');
    assert.equal(qaSay(F), 0, 'QA otomatik sonucu görür'); assert.equal(isaret(F.elInner(F.deck.slides[1].els[1], true), N4), 'warn', 'ön koşullu çizim görmez (ayrışma)'); }
});

/* #93 kalan-2 (RA-04): SAYISIZ iddiada yerel karar 'sayi_yok_iddia' döndüğü için bekçinin kutup koşulu (ID_BAGLAM_KOD) hiç çalışmıyordu: modelin
   hatalı "destekliyor"u kabul edilir, uzlaşma QA uyarısını ve düzenleme işaretini (uyCiz) düşürürdü. [satır, parça, dil] */
const RA4 = [['Aşılar çocuklarda otizme neden olur.', 'Geniş çalışmalar aşıların çocuklarda otizme neden olmadığını gösterdi.', 'tr'],
  ['Vaccines cause autism in children.', 'Large studies show that vaccines do not cause autism in children.', 'en'],
  ['Bence aşılar otizme neden olur.', 'Aşıların otizme neden olduğu iddiası yanlıştır; büyük çalışmalar aşıların otizme neden olmadığını gösterdi.', 'tr']];
/* üretim gerekçesi bu satırda QA uyarısı doğurmuyor (uyTur): yalnız bekçi kararı sınanır */
const RA4_B = [['The new drug cut mortality in elderly patients.', 'The new drug did not cut mortality in elderly patients.', 'en']];
/* karşı örnek: aynı kutup (iki yanda da olumsuz) ya da olumlu parça → model desteği geçer, uyarı kalkar */
const RA4_K = [['Aşılar çocuklarda otizme neden olmaz.', 'Geniş çalışmalar aşıların çocuklarda otizme neden olmadığını gösterdi.', 'tr'],
  ['Vaccines do not cause autism in children.', 'Large studies show that vaccines do not cause autism in children.', 'en'],
  ['Aşılar çocuklarda kızamığı önler.', 'Geniş çalışmalar aşıların çocuklarda kızamığı önlediğini gösterdi.', 'tr']];
const dRA4 = (l, p, dil) => uyar(deste([l, D4], [kay('https://www.ornek.gov.tr/a', [p])], { bag: [1], lang: dil }), [l]);
const modelDestek = (F, l) => { const r = iddiaOf(F, F.deck.slides[1].els[1], l), s = F.idParcaSec(r, F.kyKayit(F.deck));
  const det = F.idBekci(r.text, s, { karar: 'supported', kanit: s.parcalar.map((p) => ({ sid: p.sid, pid: p.pid, iliski: 'supports' })), neden: 'x' }); r.kontrol = F.idKayit(r, s, det, 'model', ''); return det; };
test('K5-4c #93 kalan-2 (RA-04): sayısız iddiada modelin "destekliyor"u, parçanın iddiayı en çok kapsayan cümlesi onu olumsuzluyor / yalanlıyorsa bekçiden geçmez (unverified): QA uyarısı ve düzenleme işareti kalır; karşı örnek (aynı kutup / olumlu parça) desteklenir, uyarı kalkar', () => {
  RA4.forEach(([l, p, dil]) => { const F = kur(dRA4(l, p, dil), FABT); assert.equal(F.idKarar(l, F.idParcaSec(iddiaOf(F, F.deck.slides[1].els[1], l), F.kyKayit(F.deck))).kod, 'sayi_yok_iddia', 'yerel karar yok: ' + l);
    assert.equal(qaSay(F), 1, 'önce uyarı: ' + l); const det = modelDestek(F, l); assert.equal(det.durum, 'unverified', l); assert.equal(det.kod, 'bekci', l);
    assert.equal(qaSay(F), 1, 'uyarı kalır: ' + l); assert.equal(isaret(F.elInner(F.deck.slides[1].els[1], true), l), 'warn', 'işaret kalır: ' + l); });
  RA4_B.forEach(([l, p, dil]) => { const det = modelDestek(kur(dRA4(l, p, dil), FABT), l); assert.deepEqual([det.durum, det.kod], ['unverified', 'bekci'], l); });
  RA4_K.forEach(([l, p, dil]) => { const F = kur(dRA4(l, p, dil), FABT); const det = modelDestek(F, l); assert.equal(det.durum, 'supported', 'karşı örnek: ' + l);
    assert.equal(qaSay(F), 0, 'uyarı kalkar: ' + l); assert.equal(isaret(F.elInner(F.deck.slides[1].els[1], true), l), 'yok', 'işaretsiz: ' + l); });
});
test('K5-4c-M mutasyon: bekçinin sayısız kutup koşulu (kutupOk) kaldırılırsa modelin hatalı desteği kabul edilir ve (tek cümlelik parçada) uyarı ile işaret düşer (R1 sonda RA/p16)', () => {
  const FB = fabKur(degis(ink, [[' && donemOk(p) && kutupOk(p); });', ' && donemOk(p); });']]));
  assert.deepEqual(RA4.concat(RA4_B).filter(([l, p, dil]) => modelDestek(kur(dRA4(l, p, dil), FB), l).durum !== 'supported'), [], 'eski davranış: bekçi kabul eder');
  /* RA4[2]'de parça iki önermeli (iddia yalanlanır; çalışma olumsuzlar): uzlaşmanın ikinci katı idCumleKapsam uyarıyı yine tutar, yalnız kayıt yanlış "destekli" olur */
  assert.deepEqual(RA4.slice(0, 2).filter(([l, p, dil]) => { const F = kur(dRA4(l, p, dil), FB); modelDestek(F, l); return qaSay(F) !== 0 || isaret(F.elInner(F.deck.slides[1].els[1], true), l) !== 'yok'; }), [], 'eski davranış: uyarı ve işaret düşer');
});

/* ====================================================================== K5-5: EN karşılıkları (gerçek çeviri yolu) ====================================================================== */
/* sözlük işlevleri IIFE düzeyindeki bildirimleriyle (typeof korumalı başvurular dahil, geçişli kapanış) ayrı bir vm bağlamında koşar; zamanlayıcılar
   boş. Motor (acadex-i18n.js) i18n-en.js'ten SONRA, dosya içi sözlüklerden ÖNCE yüklenir: dosya içi {*} anahtarları PAT'e girmez (çalışma anındaki gibi) */
const SF = ts.createSourceFile('ink.js', ink, ts.ScriptTarget.ES2020, true, ts.ScriptKind.JS);
const bildirimler = (sf) => { const D = new Map(); const gez = (n) => { if (ts.isVariableStatement(n) && sf.getLineAndCharacterOfPosition(n.getStart()).character === 2) n.declarationList.declarations.forEach((d) => { if (ts.isIdentifier(d.name)) D.set(d.name.text, n.getText()); }); ts.forEachChild(n, gez); }; gez(sf); return D; };
const DECL0 = bildirimler(SF);
const SOZ_AD = [...DECL0.keys()].filter((a) => /Sozluk$/.test(a));
const ceviri = (src, enSrc) => {
  const DECL = src === ink ? DECL0 : bildirimler(ts.createSourceFile('ink.js', src, ts.ScriptTarget.ES2020, true, ts.ScriptKind.JS));
  const store = { acadexUILang: 'en' }, W = { localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem() {} }, addEventListener() {}, document: { readyState: 'loading', addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] },
    setTimeout() { return 0; }, clearTimeout() {}, setInterval() { return 0; }, clearInterval() {}, requestAnimationFrame() { return 0; }, console: { log() {}, warn() {}, error() {} } };
  W.window = W; vm.createContext(W); vm.runInContext(enSrc, W); vm.runInContext(I18N, W);
  const ek = new Set(), q = SOZ_AD.slice(); q.forEach((a) => ek.add(a));
  while (q.length) (DECL.get(q.pop()).match(/[A-Za-z_$][\w$]*/g) || []).forEach((w) => { if (DECL.has(w) && !ek.has(w)) { ek.add(w); q.push(w); } });
  const kod = '(function(){ var window = this, document = this.document, localStorage = this.localStorage, deck = null, Q = function () { return null; };\n'
    + [...ek].map((x) => (SOZ_AD.indexOf(x) >= 0 ? DECL.get(x) : 'try {\n' + DECL.get(x) + '\n} catch (e) {}')).join('\n') + '\n'
    + 'var ok = {}; ' + JSON.stringify(SOZ_AD) + '.forEach(function (a) { try { eval(a)(); ok[a] = 1; } catch (e) { ok[a] = String(e && e.message); } }); return ok; }).call(window)';
  const ok = vm.runInContext(kod, W);
  return { axT: vm.runInContext('axT', W), ok };
};
const metinler = (src) => {
  const L = [], MD = obje(src, 'IM_MDURUM_TR');
  ['ON_RED_TR', 'ON_HATA_TR', 'ON_ARA_TR', 'IM_RED_TR', 'IM_MDURUM_TR', 'IM_ENGEL_TR', 'ID_KOD'].forEach((ad) => Object.values(obje(src, ad)).forEach((v) => { if (typeof v === 'string') L.push(v); }));
  Object.values(MD).forEach((v) => { L.push('Acadia önerisi alınamadı · ' + v); L.push('Öneri alınamadı (' + v + '); içerik değerlendirilmedi, yeniden denenebilir.'); });
  /* gerçek imOzet çıktısının metin düğümleri (önizleme + sonuç; her isteğe bağlı satır açık) */
  const imOzet = ozetKur(src), P = { top: 9, liste: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'].map((c, i) => ({ id: c, k: c + '@s', pri: i === 8 ? 'dusuk' : 'orta', olc: c === 'G' ? 1 : 0 })), elle: [xb('A'), xb('I', 'info')],
    oto: [{ tur: 'kisa', x: xb('B') }, { tur: 'x', x: xb('NOTES_EMPTY') }], model: [{ x: xb('C'), red: 'servis' }, { x: xb('D'), red: 'kanit' }], ara: [{ x: xb('E') }], bagli: [{ x: xb('F') }] };
  const R = { yapilan: ['x'], sonra: [{ k: 'A@s' }, { k: 'C@s' }, { k: 'H@s' }], izDg: ['B@s'], izKs: ['H@s'], izYap: [], baskaCozdu: 0, bekleyen: 0, dogrulanamadi: 0, kismi: 0, notYazildi: 2 };
  [imOzet(P, null), imOzet(P, R)].forEach((h) => h.split(/<[^>]+>/).map((t) => t.replace(/\s+/g, ' ').trim()).filter((t) => /\p{L}{2}/u.test(t) && t !== ':').forEach((t) => L.push(t)));
  /* K5-1/K5-2 kartlarının yeniden kullanılan metinleri, plan penceresi yardım parçası (sayılı), başlık tekrarı iletileri (dört bileşim) */
  L.push('Sunum değişmedi.', 'web araması yapılamadı', '2 asetata başlığın vaat ettiği formül eklendi (basımda görünür)', 'başlığı daralt',
    '3. ve 5. asetatın başlığı neredeyse aynı; tekrar ediyor olabilir.',
    '3. ve 5. asetatın başlığı neredeyse aynı; tekrar ediyor olabilir. İstediğin 12 sayfa korunur, asetat silinmez; başlıklardan birini içeriğine göre ayrıştır.',
    '3. ve 5. asetatın başlığı neredeyse aynı; tekrar ediyor olabilir. İstediğin 12 sayfa korunur, asetat silinmez; 5. asetatın başlığı işlediği kavrama daraltılabilir.',
    '3. ve 5. asetatın başlığı neredeyse aynı; tekrar ediyor olabilir. İstenen ya da zorunlu bölüm silinmez; başlıklardan birini içeriğine göre ayrıştır.',
    '3. ve 5. asetatın başlığı neredeyse aynı; tekrar ediyor olabilir. İstenen ya da zorunlu bölüm silinmez; 3. asetatın başlığı işlediği kavrama daraltılabilir.');
  return L.filter((v, i, a) => a.indexOf(v) === i);
};
let C0 = null; const C = () => C0 || (C0 = ceviri(ink, EN));
test('K5-5 #93 görünür metinleri İngilizce arayüzde gerçek çeviri yolundan geçer: ret/hizmet/arama/engel/kanıt kodu sözlükleri, bileşik durum satırları, gerçek imOzet çıktısı, plan penceresi formül satırı (sayılı), başlık tekrarı iletileri', () => {
  const c = C(); assert.deepEqual(Object.entries(c.ok).filter(([, v]) => v !== 1), [], 'sözlük işlevleri koştu'); assert.ok(SOZ_AD.length >= 10 && SOZ_AD.indexOf('imSozluk') >= 0 && SOZ_AD.indexOf('onarSozluk') >= 0);
  const L = metinler(ink), eksik = L.filter((s) => { const r = c.axT(s); return r === s || TRH.test(r); });
  assert.ok(L.length >= 100, 'liste beklenenden kısa: ' + L.length); assert.deepEqual(eksik, [], 'EN karşılığı yok:\n' + eksik.join('\n'));
  assert.equal(c.axT('2 asetata başlığın vaat ettiği formül eklendi (basımda görünür)'), '2 slide(s) received the formula their title promises (visible in print)');
  assert.equal(c.axT('Önerilen metin boş, aynı ya da çok uzun.'), 'The proposed text is empty, unchanged or too long.', 'K5-1 kart gerekçesi');
  assert.ok(EN.indexOf('"asetata başlığın vaat ettiği formül eklendi (basımda görünür)"') >= 0, 'eski anahtar (sunum-93-kurgu S2) kalır');
});
test('K5-5-M mutasyon: (a) sayılı anahtar silinirse formül satırı Türkçe kalır; (b) imSozluk girdisi bozulursa ilgili satır Türkçe kalır (K5-5 yakalar)', () => {
  const en1 = EN.split('\n').filter((l) => l.indexOf('"{#} asetata başlığın vaat ettiği formül eklendi (basımda görünür)"') < 0).join('\n'); assert.notEqual(en1, EN, 'anahtar i18n-en.js\'te olmalı');
  const s = '2 asetata başlığın vaat ettiği formül eklendi (basımda görünür)'; assert.equal(ceviri(ink, en1).axT(s), s);
  const t = 'Yapay zekâ yanıtı okunamadı (biçim bozuk); içerik değerlendirilmedi, yeniden denenebilir.'; assert.ok(metinler(ink).indexOf(t) >= 0);
  assert.equal(ceviri(degis(ink, [["json: 'The AI reply could not be read", "jsonX: 'The AI reply could not be read"]]), EN).axT(t), t);
});

/* ====================================================================== K5-6: paylaşım · PPTX · ölçüm anahtarları ====================================================================== */
const ALAN93 = ['guvW', 'vaat', 'plan', 'puanIz', 'butunluk', 'gundem', 'iddia', 'kontrol', 'imRapor'];
test('K5-6 #93 alanları paylaşım görüntüsüne (snapKur → elHTML(e,false)), PPTX\'e (exportPptx) ve ölçüm anahtarlarına (deckKey, kaliteGovde, gorselAnahtar) girmez; Acadia koşu kayıtları yalnız bellekte (WeakMap); sürüm anlık görüntüsü quality/butunluk taşımaz', () => {
  assert.match(satir(ink, '  var snapKur = function'), /temaDekor\(s\)\.concat\(mkPay\(d, s\.els\), temaAlt\(s\)\)\.map\(function \(e\) \{ return elHTML\(e, false\); \}\)/, 'paylaşım görüntüsü yalnız öğe çizimi (düzenleme işareti kapalı)');
  assert.doesNotMatch(satir(ink, '  var snapKur = function'), /notes|kaynaklar|quality/, 'paylaşıma not/kaynak kaydı/puan girmez');
  const ELH = cut(ink, '  var elHTML = function (e, edit) {', '  var slideHTML = function'), PP = cut(ink, '  var exportPptx = async function (btn) {', '  var pptxBtn = ');
  ALAN93.concat(['qualityKey', 'why']).forEach((k) => { assert.doesNotMatch(ELH, new RegExp('\\.' + k + '\\b'), 'elHTML ' + k); assert.doesNotMatch(PP, new RegExp('\\.' + k + '\\b'), 'PPTX ' + k); });
  const ELI = cut(ink, '  var elInner = function (e, edit) {', '  var elHTML = function').replace(/edit && [^;]*warn[^;]*;/g, ''); ALAN93.forEach((k) => assert.doesNotMatch(ELI, new RegExp('\\.' + k + '\\b'), 'elInner ' + k));
  /* çalışan kanıt: düzenleme dışı çizim kanıt sonucundan bağımsız */
  { const F = kur(d4()), e = F.deck.slides[1].els[1], a = F.elInner(e, false); kontrolYaz(F, N4, 'supported'); assert.equal(F.elInner(e, false), a); assert.doesNotMatch(a, /warn/); }
  const A = new Function('kyHash', 'var arr = function (a) { return Array.isArray(a) ? a : []; }, fontYedek = 0, chartVals = function () { return 0; }, titleOf = function (s) { var h = arr(s.els).filter(function (e) { return e.type === "h"; })[0]; return h ? h.text : ""; };\n'
    + satir(ink, '  var deckKey = function') + '\n' + cut(ink, '  var kaliteGovde = function', '  var kaliteAnahtar = function') + cut(ink, '  var gorselAnahtar = function', '  var gorselTaze = function')
    + '\n return { deckKey: deckKey, kaliteGovde: kaliteGovde, gorselAnahtar: gorselAnahtar };')(H);
  const D = (o) => ({ title: 'T', quality: { score: 80, puanIz: o.p }, butunluk: o.b, slides: [{ id: 's1', lay: 'list', notes: 'Not.', plan: { id: 'p1', amac: o.a, tasarim: 'kart' }, vaat: { istenen: o.v }, guvW: o.g, gundem: o.gu,
    els: [{ id: 'h', type: 'h', text: 'Başlık' }, { id: 'u', type: 'ul', text: 'Madde 12', iddia: o.i, warn: o.w, why: o.y }] }] });
  const a = D({ p: 'x1', b: { talep: ['swot'] }, a: 'amaç', v: 4, g: [{ yer: 'not', metin: 'Not.', why: 'w' }], gu: ['A'], i: [{ cid: 'c1', kontrol: { durum: 'supported' } }], w: ['Madde 12'], y: { 'Madde 12': 'x' } });
  const b = D({ p: 'y2', b: {}, a: 'başka', v: 6, g: [], gu: [], i: [], w: [], y: {} });
  ['deckKey', 'kaliteGovde', 'gorselAnahtar'].forEach((k) => assert.equal(A[k](a), A[k](b), k + ' #93 alanlarından bağımsız'));
  const c = kopya(b); c.slides[0].els[1].text = 'Madde 13'; assert.notEqual(A.kaliteGovde(c), A.kaliteGovde(b), 'karşı örnek: görünür metin anahtarı değiştirir'); assert.notEqual(A.gorselAnahtar(c), A.gorselAnahtar(b));
  assert.match(satir(ink, '  var IM_MAX_IS = '), /imRapor = typeof WeakMap === 'function' \? new WeakMap\(\) : null/, 'koşu kayıtları desteye/kayda girmez');
  const SV = satir(ink, '  var svDeste = function'); assert.match(SV, /return \{ title: [^}]*kaynaklar: [^}]*\}; \};$/); ['quality', 'butunluk', 'imRapor', 'puanIz'].forEach((k) => assert.doesNotMatch(SV, new RegExp(k), 'sürüm anlık görüntüsü ' + k));
});

/* ================= #94 F-06: test sayımı — atlanan GEÇTİ sayılmaz, başarısız düşer, eksik modül ÇALIŞTIRILAMADI ================= */
test('F06 makeRunner + run-all: (1) gerçek assert hatası → FAIL + çıkış 1; (2) bir geçen + bir senkron + bir async ATLANDI → "1 test gecti, 2 atlandi", "ok" yalnız 1; (3) run-all: geçen/atlanan/başarısız/eksik modül ayrı ve SONUC atlananı yayın kabulü saymaz', () => {
  const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawnSync } = require('node:child_process');
  const D = fs.mkdtempSync(path.join(os.tmpdir(), 'ax-f06-'));
  try {
    fs.copyFileSync(path.join(__dirname, '_ts-extract.js'), path.join(D, '_ts-extract.js'));
    fs.copyFileSync(path.join(__dirname, 'run-all.js'), path.join(D, 'run-all.js'));
    const bas = "'use strict'; const assert = require('node:assert/strict'); const { makeRunner } = require('./_ts-extract.js'); const { test, summary } = makeRunner();\n";
    fs.writeFileSync(path.join(D, 'a-karisik.js'), bas + "test('gecen', () => { assert.equal(1, 1); });\ntest('atlanan', () => { console.log('  ATLANDI  bagimlilik yok'); });\ntest('atlanan2', async () => { console.log('    · ATLANDI (Chrome yok)'); });\nsummary();\n");
    fs.writeFileSync(path.join(D, 'b-hata.js'), bas + "test('gecen', () => { assert.ok(true); });\ntest('kalan', () => { assert.equal(1, 2); });\nsummary();\n");
    fs.writeFileSync(path.join(D, 'c-eksik.js'), "'use strict'; const assert = require('node:assert'); require('./yok-boyle-modul'); assert.ok(1);\n");
    const kos = (f) => spawnSync(process.execPath, [path.join(D, f)], { encoding: 'utf8', env: Object.assign({}, process.env, { NODE_PATH: path.join(__dirname, '..', 'node_modules') }) });      /* _ts-extract typescript'i repodan alır */
    const a = kos('a-karisik.js'), b = kos('b-hata.js');
    assert.equal(a.status, 0, a.stderr);
    assert.match(a.stdout, /\n1 test gecti, 2 atlandi\n/);
    assert.equal((a.stdout.match(/^  ok /gm) || []).length, 1, 'atlanan test "ok" yazmamalı');
    assert.equal((a.stdout.match(/^  atla /gm) || []).length, 2);
    assert.equal(b.status, 1); assert.match(b.stderr, /FAIL  kalan/); assert.match(b.stdout, /1 test gecti \(BASARISIZ/);
    const r = kos('run-all.js');
    assert.equal(r.status, 1, 'gerçek başarısızlık çıkışı düşürmeli');
    assert.match(r.stdout, /GECTI   1 dosya, 1 test, 2 ATLANDI \(gecti sayilmadi\)/);
    assert.match(r.stdout, /FAIL  b-hata\.js/);
    assert.match(r.stdout, /eksik: \.\/yok-boyle-modul/);
    fs.unlinkSync(path.join(D, 'b-hata.js'));
    const r2 = kos('run-all.js');
    assert.equal(r2.status, 0);
    assert.match(r2.stdout, /SONUC: gercek basarisizlik yok — 2 kontrol ATLANDI, 1 dosya CALISTIRILAMADI \(yayin kabulu icin ayrica kosulmali\)/);
  } finally { fs.rmSync(D, { recursive: true, force: true }); }
});

test('K5-AG hiçbir test ağa çıkmadı (taklit sunucu dışında)', async () => { assert.equal(AG, 0); });

/* BİLİNEN AÇIK (K5-6, önceden var, #80 L-10'dan beri; #93 §B4 not cümlelerini guvW'a daha sık taşıdığı için yüzey genişledi). GEÇTİ sayılmaz, her koşuda basılır. */
{ const S = cut(readSource('supabase/migrations/20261128b_sunum_inceleme.sql'), 'create or replace function public.review_open', 'end $$;'), notDal = cut(S, 'if not l.notlar then', 'end if;');
  if (/guvW/.test(notDal)) console.log('  NOT  review_open not dalı guvW süzüyor: K5-6 sızıntısı kapanmış görünüyor; PGLite sınaması (tests/sunum-surum-isbirligi.js B) eklenmeli.');
  else console.log('  BİLİNEN AÇIK  review_open (20261128b) not gizliyken yalnız asetatın notes alanını siler; guvW {yer:\'not\', metin} girdisi (konuşmacı notundan cümle) inceleyiciye gider. Düzeltme SQL ister (göç + elle SQL Editor): rapor K5 §6.'); }

summary();
