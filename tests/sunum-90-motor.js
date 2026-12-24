/* ==========================================================================
   ACADEX — #90 BAĞLAMA DUYARLI GÖRSEL MOTOR · TR/EN EŞİTLİĞİ · ACADIA ÜRÜN KALİTESİ (tests/sunum-90-motor.js)

   NEDEN VAR (05.12.2026): #89 canlı testinde üç deste üretildi: Rönesans (2 gerçek görsel), Güneş (1 fotoğraf + 1 tablo),
   Medical (1 fotoğraf + 1 tablo). Sunucu günlüğü "istenen:2 / istenen:1" diyordu: arama değil, İSTEMCİ yalnız kapak + 1–2 asetat
   için fotoğraf istiyordu. Kök (sondayla ölçüldü): Mona Lisa, Davut, Atina Okulu gibi güçlü ipuçlu asetatlarda yan fotoğraf yuvası tek
   genişlikte (360 px) denendi; üç uzun maddeli klasik liste 26 → 21 px'e inmek zorundaydı (DUSUS_MAX 4) ve kartlı/sütunlu çeşitte
   sütunlar 159 px'e daralıyordu (SATIR_EM kuralı) → miss:sigmaz. Yazıcı model "görselli asetatta ≤12 sözcük" kuralına uymuyordu
   (aynı istemdeki genel 12–22 sözcük kuralı baskın geliyordu).
   Düzeltme: yuva aynı ölçüm kurallarıyla (taşma yok, 18 px tabanı, en çok 4 px küçülme, dar sütun kuralı) daha dar fotoğrafla yeniden
   denenir (YUVA.sag.dar, YUVA.yan.dar); istem görselli asetat sınırını genel kuralın üstüne koyar; görsel istatistiği türlere ayrılır.
   Fixture metinleri canlı PPTX'lerden birebir (tests/fixtures/sunum-90-*.json); görsel ipuçları ve sunucu yanıtı TAKLİTTİR:
   bu testler yerleşim motorunun davranışını kanıtlar, canlı arama/model kalitesini kanıtlamaz.
   A: kaynak dilimi · C: gerçek Chrome + üretim hattı (yoksa ATLANDI, geçti sayılmaz)
   Çalıştırma:  node tests/sunum-90-motor.js
   ========================================================================== */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, read, duzenek, yeniSunucu } = require('./_capraz-duzenek.js');

const ink = readSource('js/acadex-ink.js');
const SRV = readSource('supabase/functions/sunum-research/index.ts');
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, 'dilim yok: ' + a); const j = src.indexOf(b, i + a.length); assert.ok(j > i, 'dilim sonu yok: ' + b); return src.slice(i, j); };
const FX = (ad) => JSON.parse(read('tests/fixtures/sunum-90-' + ad + '.json'));

/* ---------- A: kaynak ---------- */
test('A1 yuva dar fotoğrafla yeniden denenir; ölçüm kuralları (taşma, 18 px, 4 px, dar sütun) aynen korunur, yeni yuvaDene çağrı yeri yok', () => {
  assert.match(ink, /sag: \{ rol: 'side', w: 360,[^}]*dar: \[300, 260\] \}/);
  assert.match(ink, /yan: \{ rol: 'side', w: 300,[^}]*dar: \[240\] \}/);
  const y = cut(ink, '  var yuvaDene = function', '  /* Bildirilen biçimleri');
  assert.match(y, /form === '' \|\| form === 'sol' \? \[0\]\.concat\(YUVA\.sag\.dar\) : form === 'yan' \? \[0\]\.concat\(YUVA\.yan\.dar\) : \[0\]/);
  assert.match(y, /\/\^\(cover\|quote\)\$\/\.test\(sl\.lay \|\| ''\) \? \[0\]/, 'kapak ve alıntı tam sayfa düzeni dar denemeye girmez');
  assert.match(y, /if \(gw\) q\[0\]\.yuvaW = gw;/);
  assert.match(y, /if \(\(e\.size < GOVDE_MIN && e\.size < o\) \|\| o - e\.size > DUSUS_MAX\) return null;/, 'küçülme kuralı gevşetilmedi');
  assert.match(ink, /GOVDE_MIN = 18, DUSUS_MAX = 4, ALAKA_MIN = 0\.35, BUTCE_ORAN = 0\.4, SATIR_EM = 9;/);
  assert.match(cut(ink, '  var placePhoto = function', '  /* ---------- FOTOĞRAF YUVASI MOTORU'), /w = p\.yuvaW \|\| S\.w;/);
  assert.match(cut(ink, '  var placeYan = function', '  /* \'yer\''), /w = p\.yuvaW \|\| Y\.w,/);
  assert.equal((ink.match(/yuvaDene\(/g) || []).length, 2, 'yuvaDene yalnız gorselSec ve illustrate denemesinden çağrılır');
});
test('A2 görsel istatistiği türlere ayrılır (fotoğraf ≠ son QA görüntüsü); hat kayıpları nedenleriyle sayılır', () => {
  const g = cut(ink, '  var GO_NEDEN = ', '  var imOlcum = function');
  assert.match(g, /e\.type === 'img' && e\.src && \(e\.creditId \|\| e\.kaynak\)\) o\.foto\+\+/, 'yalnız gerçek (künyeli/kaynaklı) fotoğraf sayılır');
  ['tablo', 'grafik', 'diyagram', 'simge', 'ipucu', 'yerlesen'].forEach((k) => assert.ok(g.includes('o.' + k), k));
  ['miss:sigmaz', 'miss:butce', 'miss:aday-yok', 'miss:alaka', 'miss:profil'].forEach((k) => assert.ok(g.includes("'" + k + "'"), k));
  const fn = new Function('arr', g + '; return gorselSayim;')((x) => (Array.isArray(x) ? x : []));
  const o = fn({ slides: [{ els: [{ type: 'img', src: 'a', creditId: 'c' }, { type: 'img', src: '', creditId: 'c' }], gorsel: { q: 'x', durum: 'hit' } },
    { els: [{ type: 'table' }, { type: 'chart' }, { type: 'mmd' }], gorsel: { entity: 'E', durum: 'miss:sigmaz' } }, { els: [{ type: 'img', src: 'b' }] }] });
  assert.deepEqual([o.foto, o.tablo, o.grafik, o.diyagram, o.ipucu, o.yerlesen, o.kayip['sığmadı']], [1, 1, 1, 1, 2, 1, 1]);
  assert.match(cut(ink, '  var imOlcum = function', '  var imDug = function'), /p\.push\(gorselSayimMetin\(deck\)\);/);
  assert.equal((ink.match(/\n  var gorselOzet = function/g) || []).length, 1, 'VQA kalıcı özeti gorselOzet tek tanım kalır (aynı adlı ikinci var onu ezer)');
});
test('A3 yazıcı istemi: görselli asetat sınırı genel 12–22 sözcük kuralının üstündedir (yalnız Gemini bloğu)', () => {
  assert.match(SRV, /A slide with an "image" shows at most 3 bullets of at most 12 words each \(the photo takes a third of the slide\); this overrides the 12-22 word bullet rule, and the rest of each point goes into the notes\./);
});

test('A4 sunucu görsel araması: ad ipucu (eser/kişi) stokla ikame edilmez, arşiv (Wikipedia + Commons) adayları toplanır; somut sorgu stokla aranır; İngilizce sorgu İngilizce dizinde', async () => {
  const ts = require('typescript');
  const J = ts.transpileModule(SRV, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  const d = (a, b) => { const i = J.indexOf(a), j = J.indexOf(b, i); assert.ok(i >= 0 && j > i, 'dilim ' + a); return J.slice(i, j); };
  const kod = 'const UNSPLASH_MAX = 5;\n' + d('const ADAY_K = 5;', 'async function resolveImages') + d('async function resolveImages', '\n}\n') + '\n}\n' + d('const GORSEL_BOS = ', 'const aspHit = ') + '; return resolveImages;';
  const cagri = [], ft = (id, alt, ek) => Object.assign({ id, alt, w: 1200, h: 800, large: 'https://x.test/' + id + '.jpg', thumb: '', photographer: 'p', page: 'https://x.test/p/' + id, source: 'S', title: alt }, ek || {});
  const stub = {
    unsplashSearch: async (q) => { cagri.push('u:' + q); return { photos: [ft('u1', 'dinner table restaurant supper'), ft('u2', q + ' scene')], rate: false, ok: true }; },
    pexelsSearch: async (q, n, lang) => { cagri.push('p:' + q + ':' + lang); return [ft('p1', q + ' photo')]; },
    commonsSearch: async (q) => { cagri.push('c:' + q); return /Last Supper/.test(q) ? [ft('c1', 'The Last Supper Leonardo da Vinci fresco', { desc: 'The Last Supper by Leonardo da Vinci, Santa Maria delle Grazie' }), ft('c2', 'Last Supper restoration detail', { desc: 'Last Supper Leonardo detail of apostles' })] : []; },
    wikiImage: async (e) => { cagri.push('w:' + e); return null; },
  };
  const RI = new Function(...Object.keys(stub), kod)(...Object.values(stub));
  const r = await RI([{ i: 4, q: '', entity: 'The Last Supper (Leonardo)' }, { i: 6, q: 'battery energy storage container', entity: '' }], 'tr', 'Rönesans sanatı', []);
  assert.ok(!cagri.some((c) => /^[up]:.*Last Supper/i.test(c)), 'ad ipucu stokta arandı: ' + cagri.join(' | '));
  const c4 = r.cands.filter((x) => x.i === 4); assert.ok(c4.length >= 2 && c4.every((x) => x.source === 'S' && /Last Supper/.test(x.alt)), 'arşiv adayları: ' + JSON.stringify(c4.map((x) => x.alt)));
  assert.ok(cagri.includes('u:battery energy storage container'), 'somut sorgu stokta aranmalı: ' + cagri.join(' | '));
  assert.equal(r.sayim.stokAtlandi, 1); assert.equal(r.sayim.arsiv, 1);
  const r2 = await RI([{ i: 2, q: 'solar inverter rooftop', entity: '' }], 'tr', 'Güneş', []);      /* unsplash ilk sonucu uymazsa Pexels İngilizce dizinde */
  assert.ok(!cagri.some((c) => /^p:solar inverter rooftop:tr$/.test(c)), 'İngilizce sorgu tr-TR dizininde arandı: ' + cagri.join(' | ')); void r2;
});

/* ---------- B: kaynak niteliği · tarih · panel · hata iletileri ---------- */
const TSJ = (() => { const ts = require('typescript'); return ts.transpileModule(SRV, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText; })();
test('B1 kaynak tarihi: adresteki /YYYY/MM(/DD)/ yolu yayın yılıdır, sayfadaki "Updated 2026"/© yılı onu ezmez (canlı bcm.edu → "(2026)"); Vikipedi dokunma zamanı yayın tarihi sayılmaz', () => {
  const d = (a, b) => { const i = TSJ.indexOf(a), j = TSJ.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return TSJ.slice(i, j); };
  const findYear = new Function(d('const AY = ', 'const findYear') + d('const findYear', '\n};\n') + '\n};\n; return findYear;')();
  assert.equal(findYear('Updated December 2026. © 2026 Baylor College of Medicine. How to think about screening', 'https://blogs.bcm.edu/2024/06/18/how-to-think/'), '2024');
  assert.equal(findYear('Published March 3, 2023', 'https://example.org/report'), '2023', 'adreste tarih yoksa eski davranış');
  assert.match(SRV, /date: "", lang \} as Wiki;/, 'Vikipedi pg.touched yayın tarihi diye yazılmaz');
  assert.doesNotMatch(SRV, /date: String\(pg\?\.touched/);
});
test('B2 kaynak niteliği genel sınıflarla (konu listesi değil): satış/ürün, kullanıcı paylaşımı, blog, video, poliçe sıralamada geri düşer ama ENGEL değildir; istemci kuralları sunucunun birebir kopyası; prezi iki engel listesinde', () => {
  const m = (re) => { const x = SRV.match(re); assert.ok(x, String(re)); return x[1]; };
  const ic = (re) => { const x = ink.match(re); assert.ok(x, String(re)); return x[1]; };
  assert.equal(ic(/var KK_KULLANICI = (\/[^\n]+?\/i), KK_SATIS_YOL/), m(/const KN_KULLANICI = (\/[^\n]+\/i);/));
  assert.equal(ic(/KK_SATIS_YOL = (\/[^\n]+?\/), KK_VIDEO_YOL/), m(/const KN_SATIS_YOL = (\/[^\n]+?\/), KN_VIDEO_YOL/));
  assert.equal(ic(/KK_VIDEO_YOL = (\/[^\n]+\/);\n/), m(/KN_VIDEO_YOL = (\/[^\n]+\/);\n/));
  const kb = [...ic(/var KK_BASLIK = (\[[^\n]+\]);/).matchAll(/\['(\w+)', (\/.+?\/i)\]/g)].map((x) => [x[1], x[2]]), sb = [...m(/const KN_BASLIK: \[string, RegExp\]\[\] = (\[[^\n]+\]);/).matchAll(/\["(\w+)", (\/.+?\/i)\]/g)].map((x) => [x[1], x[2]]);
  assert.deepEqual(kb, sb); assert.equal(kb.length, 5);      /* #92: + arac, sinav (istemci = sunucu; sunum-92 E bölümü karşı örnekleriyle) */
  assert.ok(/"slideshare\.net", "prezi\.com"\]/.test(SRV) && /"slideshare\.net", "prezi\.com"\]/.test(ink), 'prezi kullanıcı sunumu: iki engel listesinde birlikte');
  assert.match(SRV, /- KN_CEZA \* \(\(b\._kn \? 1 : 0\) - \(a\._kn \? 1 : 0\)\)/, 'sıralama cezası (başka sıralama terimi eklenebilir: v3.1 konu dışı cezası)'); { const i0 = SRV.indexOf('const web = tek.liste'), zincir = SRV.slice(i0, SRV.indexOf('/* v1.0 P02-KS:', i0)); assert.ok(zincir.length > 800, 'web zinciri dilimi'); assert.doesNotMatch(zincir, /\.filter\(\(r: any[^)]*\) => [^\n]*!r\._kn\b/, 'zayıf kaynak SİLİNMEZ (yalnız geri düşer; yalnız geri çekilmiş yayın aday dışı)'); }
  const kod = cut(TSJ, 'const KN_KULLANICI', 'const knSinif') + cut(TSJ, 'const knSinif', '\n};\n') + '\n};\n; return knSinif;';
  const TRUSTED = /\.(gov|edu)(\.[a-z]{2})?$|wikipedia\.org$/;
  const knSinif = new Function('hostOf', 'TRUSTED', kod)((u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }, TRUSTED);
  assert.equal(knSinif('https://blogs.bcm.edu/2024/06/18/x/', 'How to think'), 'blog', '.edu blogu akademik kurum değil');
  assert.equal(knSinif('https://www.aetna.com/cpb/medical/data/100_199/0140.html', 'Genetic Testing - Medical Clinical Policy Bulletins'), 'police');
  assert.equal(knSinif('https://www.labcorp.com/womens-health/educational-videos', 'Educational Videos | Women’s Health'), 'video');
  assert.equal(knSinif('https://www.academia.edu/123/x', 'Paper'), 'kullanici');
  assert.equal(knSinif('https://shop.example.com/products/mona-lisa-canvas', 'Mona Lisa'), 'ticari');
  assert.equal(knSinif('https://www.example.com/x', 'Konteyner sistemi', 'Sepete ekle · Ücretsiz kargo · Teklif al'), 'ticari', 'sayfa içeriğinde iki satış imi');
  assert.equal(knSinif('https://www.nih.gov/news/x', 'Screening'), '', 'kurumsal kaynak');
  assert.equal(knSinif('https://www.britannica.com/art/Renaissance-art', 'Renaissance art'), '', 'ansiklopedi zayıf sayılmaz');
  /* #90 denetim (06.12): TR = EN; "satın alma" ad biçimi ve yalın "poliçe" kaynak türü değildir, tek tür imi iki kez geçmesi ticari değildir */
  [['Tüketici Satın Alma Davranışı', 'Consumer Purchasing Behavior'], ['Satın Alma Yönetimi ve Tedarik', 'Procurement Management and Supply'], ['Sağlık Poliçelerinde Ahlaki Tehlike', 'Moral Hazard in Health Insurance']]
    .forEach(([tr, en]) => { assert.equal(knSinif('https://www.example.org/a', tr), '', tr); assert.equal(knSinif('https://www.example.org/a', en), '', en); });
  assert.equal(knSinif('https://www.example.org/a', 'Hemen Satın Al – Konteyner'), 'ticari'); assert.equal(knSinif('https://www.example.org/a', 'Buy now – Container'), 'ticari');
  assert.equal(knSinif('https://www.example.org/a', 'Klinik Poliçe Bülteni'), 'police'); assert.equal(knSinif('https://www.example.org/a', 'Clinical Policy Bulletin'), 'police');
  assert.equal(knSinif('https://www.example.org/a', 'Checkout UX araştırması', 'Online satın alma davranışında checkout adımı. Checkout terk oranı %70.'), '', 'tek tür imi tekrar');
  assert.equal(knSinif('https://www.example.org/a', 'Checkout UX research', 'The checkout step in online purchasing. Checkout abandonment is 70%.'), '');
  assert.equal(knSinif('https://www.example.org/a', 'Kamu tedariki', 'Kamu kurumları teklif alma sürecinde stoktaki malzemeyi sayar; satın alma birimi teklif almadan karar vermez.'), '', 'tedarik metni');
  assert.equal(knSinif('https://www.example.org/a', 'Public procurement', 'Agencies count the stock in the warehouse before requesting quotes; investors buy stock in markets.'), '');
  assert.equal(knSinif('https://www.example.org/a', 'SATIN AL – Konteyner'), 'ticari'); assert.equal(knSinif('https://www.example.org/a', 'BUY NOW – Container'), 'ticari');
});
test('B3 istemci kalite: zayıf tür yalnız bilgi (SOURCE_WEAK_TYPE info), "güvenilmez" yazılmaz (guvenilir true|null); kalite sürümü 4; kaynakça notu "her bilgi bu kaynaklardan" diye yanlış güvence vermez', () => {
  assert.match(ink, /var KK_SURUM = 8;/);      /* KAYNAK GÜVENİLİRLİĞİ v3.0: 6 → 8 (bağımsız sinyal anlaşması, ön baskı, ipucu; eski kayıt yeniden hesaplanır) */      /* #92: tür kümesi genişledi (arac, sinav), eski kayıt yeniden hesaplanır; MASTER V3 FIX-07: geri/yz/parazit/topluluk → 6 */
  assert.match(ink, /SOURCE_WEAK_TYPE: \['info',/);
  assert.match(ink, /guv = !!h && KK_GUVEN\.test\(h\) && !nit/);
  assert.doesNotMatch(ink, /every fact and number in the deck comes from these sources|Sunumdaki her bilgi ve rakamın bu kaynaklardan geldiğini|bütün verilerin bu kaynaklardan geldiğini|every figure in the deck comes from these sources/);
});
test('B4 panel: yalnız bilgi düzeyi VE eylemsiz aileler "küçük öneriler" altında katlanır; kritik/yüksek/orta, sayı/atıf/sayım/istek, güvenlik ve çelişki asla katlanmaz', () => {
  const b = cut(ink, '    var imAz = function (g)', '    var imSat = function (g)');
  assert.match(b, /g\.pri === 'dusuk' && !dz\[g\.k\] && !\/\^\(eksik\|sayim\|sayi\|atif\|diger:\)\/\.test\(g\.k\)/);
  assert.match(b, /SAFETY_\|KONTROL_CONTRADICTED\$\|CLAIM_SOURCE_CONFLICT\$/);
  /* #93 §B6 (bilerek değişti): katlanan satır AİLE sayıyordu (Gz.length), aşağıdaki "N bulgu" ve Düşük çipi BULGU sayıyordu; canlıda "1 küçük öneri" ile
     "Düşük 9" yan yana duruyordu. Artık katlanan ailelerdeki bulgu sayısı yazılır (GzN). Katlama kuralı (yukarıdaki iki satır) ve EN anahtarı aynı. */
  assert.match(ink, /var GzN = Gz\.reduce\(function \(n, g\) \{ return n \+ g\.x\.length; \}, 0\);/);
  assert.match(ink, /<details class="im-az" data-im-az data-im-az-bulgu="' \+ GzN \+ '"><summary>' \+ GzN \+ ' küçük öneri \(isteğe bağlı\)<\/summary>/);
  assert.match(ink, /'\{#\} küçük öneri \(isteğe bağlı\)': '\{#\} minor suggestions \(optional\)'/);
});
test('B5 hata iletileri ham kod değil: zaman aşımı/yazım/kaynak yok/anahtar yok kendi metniyle; toplu onarım durumu ("kapali", "sinir") dostça metinle', () => {
  const ar = ink.match(/  var AR_KOD = (\{[^\n]+?\});/)[1];
  ['timeout', 'write_failed', 'few_sources', 'no_sources', 'no_key', 'rate'].forEach((k) => assert.ok(ar.includes(k + ':'), k));
  const IM = new Function(cut(ink, '  var IM_MDURUM_TR = ', '  var imPaint = null;') + '; return imMDurum;')();
  assert.match(IM('kapali'), /kapalı/); assert.match(IM('sinir'), /birkaç dakika/); assert.match(IM('bilinmeyen'), /yanıt vermedi/);
  assert.doesNotMatch(ink, /'Acadia önerisi alınamadı \(' \+ m\.durum \+ '\)/);
});

/* ---------- C: gerçek Chrome + üretim hattı (araştırma → basım → illustrate → yerleşim) ---------- */
const KANCA = "  window.__U = { deck: function () { return deck; } };\n";
const kos = (F, o) => new Promise((res, rej) => {
  o = o || {}; const { W, sayfa } = duzenek(o.ink ? { ink: o.ink } : undefined); const H = yeniSunucu({ senkron: true });
  H.srv.listen(0, '127.0.0.1', () => {
    const govde = `
  window.currentUserProfile = { department: 'Kamu Yönetimi', full_name: 'Deneme' }; window.print = function () {};
  var ILL = [], F = ${JSON.stringify(F)}; var Qp = function (s) { return d.querySelector('[data-plotdlg] ' + s); };
  var foto = function (i, k, q) { return { id: 'f' + i + k, alt: q + ' photo ' + k, w: 1200, h: 800, thumb: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', large: 'https://img.test/' + i + '-' + k + '.jpg', photographer: 'T', page: 'https://commons.wikimedia.org/wiki/File:' + i + '-' + k, source: 'Wikimedia Commons', source_url: 'https://commons.wikimedia.org', license: 'CC BY', license_url: '', title: q, skor: 0.8 - k * 0.1, i: i }; };
  window.supabaseClient.functions.invoke = function (name, opt) { var b = (opt && opt.body) || {};
    if (name === 'sunum-research' && b.action === 'research') return new Promise(function (r) { setTimeout(function () { r({ data: JSON.parse(JSON.stringify(F.sunucu)), error: null }); }, 300); });
    if (name === 'sunum-research' && b.action === 'illustrate') { ILL.push(b.slides.map(function (s) { return s.i; })); var c = []; b.slides.forEach(function (s) { [0, 1, 2].forEach(function (k) { c.push(foto(s.i, k, s.entity || s.q || s.title)); }); }); return Promise.resolve({ data: { photos: [], cands: c, sayim: {} }, error: null }); }
    return Promise.resolve({ data: b.action === 'plan' ? { plan: null, durum: 'kapali' } : {} }); };
  await sakin(); S.temaSec(TEMA); await sakin();
  await window.axSunumPlot({ topic: F.konu, n: F.n || 12 }); var wb = Qp('[data-pl-web]'); if (wb) wb.checked = true;
  if (F.dil === 'en') { var ls = Qp('input[name=pl-lang][value=en]'); if (ls) { ls.checked = true; ls.dispatchEvent(new Event('change', { bubbles: true })); } }
  Qp('[data-pl-go]').click(); await bekle(1500); var ok = Qp('[data-pl-ok]'); if (ok) ok.click(); await bekle(4000); await dur(3000);
  var D = window.__U.deck(); R.ILL = ILL;
  R.sl = D.slides.map(function (s) { return { lay: s.lay, durum: s.gorsel ? s.gorsel.durum : '', notes: s.notes || '',
    els: s.els.map(function (e) { return { type: e.type, text: e.text || '', size: e.size || 0, x: e.x, y: e.y, w: e.w, h: e.h, src: e.src || '', creditId: e.creditId || '', muted: !!e.muted, dz: !!e.dz }; }) }; });
  `;
    const f = path.join(W, 'c90.html'); fs.writeFileSync(f, sayfa('ok', H.srv.address().port, 0, govde).replace('  window.__S = { set:', () => KANCA + '  window.__S = { set:'));
    execFile(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1280,900', '--user-data-dir=' + path.join(W, 'prof'), '--allow-file-access-from-files', '--virtual-time-budget=300000', '--dump-dom', pathToFileURL(f).href], { maxBuffer: 64 << 20, timeout: 300000 }, (e, out) => {
      H.srv.close(); try { fs.rmSync(W, { recursive: true, force: true }); } catch (_) { /* geçici */ }
      if (e) return rej(e); const m = String(out).match(/<pre id="diag">([\s\S]*?)<\/pre>/); if (!m) return rej(new Error('diag yok'));
      const R = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&')); if (R.hata) return rej(new Error(R.hata)); res(R);
    });
  });
});
const icerikHit = (R) => R.sl.filter((s) => s.lay !== 'cover' && s.durum === 'hit');
/* görselli asetat: gövde ≥ 18 px, yazı fotoğrafla çakışmaz, tuval içinde; her fixture maddesinin sözcükleri asetatta ya da notunda (kayıp yok) */
const denetle = (R, F) => {
  icerikHit(R).forEach((s) => {
    const im = s.els.filter((e) => e.type === 'img' && e.src), yz = s.els.filter((e) => /^(ul|t)$/.test(e.type) && e.text && !e.muted && !e.dz && e.size > 12);      /* ≤12 px: künye */
    assert.ok(im.length === 1, 'tek fotoğraf');
    yz.forEach((e) => {
      assert.ok(e.size >= 18, 'gövde yazısı 18 px altında: ' + e.size);
      assert.ok(e.x >= 0 && e.x + e.w <= 961, 'tuval dışı');
      im.forEach((g) => assert.ok(!(e.x < g.x + g.w - 1 && e.x + e.w > g.x + 1 && e.y < g.y + g.h - 1 && e.y + e.h > g.y + 1), 'yazı fotoğrafla çakışıyor: ' + e.text.slice(0, 40)));
    });
  });
  const tum = R.sl.map((s) => s.els.map((e) => e.text).join(' ') + ' ' + s.notes).join(' ').toLocaleLowerCase('tr');
  F.sunucu.slides.forEach((x) => (x.bullets || []).forEach((b) => String(b).replace(/\[[\d,\s–-]+\]/g, '').toLocaleLowerCase('tr').split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 5).forEach((w) => assert.ok(tum.includes(w), 'içerik kaybı: "' + w + '" (' + b.slice(0, 50) + ')'))));
};

if (!CHROME) { console.log('  ATLANDI  C1–C4 (gerçek Chrome): Chrome yok — CHROME_BIN ile yol verin. Bu testler GEÇTİ sayılmadı.'); summary(); }
else (async () => {
  const ron = FX('ronesans'), gun = FX('gunes'), med = FX('medical'); let C1N = 0;
  await test('C1 Rönesans (canlı metin): eser ipuçlu asetatlar fotoğraf alır (kapak + ≥4; canlıda yalnız kapak + 1), gövde ≥18 px, çakışma yok, içerik kaybı yok, sayfa sayısı aynı', async () => {
    const R = await kos(ron); const h = icerikHit(R); C1N = h.length;
    assert.ok(h.length >= 4, 'içerik fotoğrafı: ' + h.length + ' · ' + R.sl.map((s) => s.durum).join(','));
    assert.equal(R.sl.length, ron.n, 'sayfa sayısı');
    assert.ok(R.sl[0].durum === 'hit', 'kapak');
    denetle(R, ron);
  });
  await test('C2 mutasyon: dar yuva kaldırılınca (#89 davranışı) aynı deste en çok 2 içerik fotoğrafına düşer ve C1’den en az 3 eksik kalır — C1 düzeltmenin kendisini ölçer', async () => {
    const m = read('js/acadex-ink.js').replace("metinMin: 300, isaretMin: 120, dar: [300, 260] }", 'metinMin: 300, isaretMin: 120, dar: [] }').replace("oranMin: 0.55, dar: [240] }", 'oranMin: 0.55, dar: [] }');
    assert.notEqual(m, read('js/acadex-ink.js'));
    const R = await kos(ron, { ink: m }), n = icerikHit(R).length; assert.ok(n <= 2 && C1N - n >= 3, 'mutasyonda içerik fotoğrafı: ' + n + ' / düzeltilmiş ' + C1N);
  });
  await test('C3 Güneş (canlı metin): kavram asetatları fotoğraf alır; KPI ve tablo asetatına fotoğraf konmaz; içerik kaybı yok', async () => {
    const R = await kos(gun); const h = icerikHit(R);
    assert.ok(h.length >= 3, 'içerik fotoğrafı: ' + h.length + ' · ' + R.sl.map((s) => s.lay + ':' + s.durum).join(','));
    R.sl.filter((s) => s.lay === 'stat' || s.lay === 'table').forEach((s) => assert.ok(!s.els.some((e) => e.type === 'img' && e.src), s.lay + ' asetatına fotoğraf'));
    denetle(R, gun);
  });
  await test('C4 Medical (EN, canlı metin, dört uzun madde): görselli asetat okunur kalır (≥18 px), tablo asetatına fotoğraf yok, içerik kaybı yok', async () => {
    const R = await kos(med); const h = icerikHit(R);
    assert.ok(h.length >= 3, 'içerik fotoğrafı: ' + h.length + ' · ' + R.sl.map((s) => s.lay + ':' + s.durum).join(','));
    R.sl.filter((s) => s.lay === 'table').forEach((s) => assert.ok(!s.els.some((e) => e.type === 'img' && e.src), 'tablo asetatına fotoğraf'));
    denetle(R, med);
  });
  summary();
})();
