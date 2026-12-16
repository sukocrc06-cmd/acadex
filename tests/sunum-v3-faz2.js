/* MASTER V3 · FAZ 2 — ÖĞRENCİ ÖNCE: SUNUM GÖRSEL KALİTESİ (F2-01…F2-10) ve Faz 1 devri (D01–D05)
   A: saf mantık (gerçek kaynaktan dilimlenen VARY süreç/tek madde çeşitleri, kisaOrta/satirTah, kardesPunto, govdeDar, imOzetSade)
   B: kaynak sözleşmeleri (çizim ↔ PPTX dikey hizası aynı öğe alanından; başlık ölçüsü değişmedi; öğrenci dili; Paket E)
   C: gerçek Chrome: pre-wrap satır sonu boşluğu sözcük taşması sayılmaz, gerçekten taşan uzun sözcük sayılır; flex dikey hizası çizilir.
      Chrome yoksa C ATLANDI (geçti sayılmaz).
   Görsel önce/sonra karşılaştırması bu testin işi değildir (kayıtlı yanıtlarla düzenek: rapor ACADEX_V3_FAZ2_RAPOR.md). */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), { execFileSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { makeRunner, readSource } = require('./_ts-extract.js');
const { test, summary } = makeRunner('sunum-v3-faz2');
const ink = readSource('js/acadex-ink.js');
const cut = (a, b) => { const i = ink.indexOf(a); assert.ok(i >= 0, 'bulunamadı: ' + a.slice(0, 50)); const j = ink.indexOf(b, i + a.length); assert.ok(j > i, 'son yok: ' + b.slice(0, 40)); return ink.slice(i, j); };
const arr = (x) => (Array.isArray(x) ? x : []);

/* ---------- Node düzeneği: sunum-duzen-zekasi ile aynı VARY dilimi ---------- */
let id = 0;
const E = (type, x, y, w, h, o) => Object.assign({ id: ++id, type, x, y, w, h, text: '', size: 24 }, o);
const head = (t) => [E('h', 70, 46, 820, 74, { text: t, size: 42 }), E('mark', 70, 118, 190, 16, {})];
const statsOf = (bb) => (bb || []).map((x) => { const m = String(x).split(' — '); return m.length > 1 ? { value: m[0], label: m[1] } : null; }).filter(Boolean);
const ILK = "var deck = { lang: 'tr' };" + ink.match(/  var ilkBuyuk = function[^\n]+/)[0] + '\n';
const V = new Function('E', 'head', 'statsOf', 'NAVY', 'BLUE', 'SOFT', 'statBoy', 'arr', 'txt',
  ILK + cut("var TINT = ['#DCE6FF'", '/* ---------- özetten taşınan zenginlik') + ';return { VARY, satirTah };')(E, head, statsOf, '#0D1838', '#2F6BFF', '#6A7593', (ss, o) => o[3], arr, (x) => String(x == null ? '' : x).trim());
const kisaOrta = new Function('arr', cut('  var kisaOrta = function', '  var LAY = {') + ';return kisaOrta;')(arr);

/* ---------- A: saf mantık ---------- */
test('F2-03 kısa liste: ≤3 madde ve ≤400 harf dikey ortalı (va:m); 4 madde, uzun metin ya da boş liste değil', () => {
  assert.equal(kisaOrta(['a', 'b']), true);
  assert.equal(kisaOrta(['tek bir madde']), true);
  assert.equal(kisaOrta(['a', 'b', 'c', 'd']), false, '4 madde: alan zaten dolu');
  assert.equal(kisaOrta(['x'.repeat(250), 'y'.repeat(200)]), false, '400 harf üstü');
  assert.equal(kisaOrta([]), false); assert.equal(kisaOrta(['', '  ']), false);
  assert.match(ink, /E\('ul', 90, 160, 780, 340, b && b\.length \? Object\.assign\(\{ text: b\.join\('\\n'\), size: 26 \}, kisaOrta\(b\) \? \{ va: 'm' \} : \{\}\)/, 'klasik liste kutusu aynı (90,160,780,340; 26 px), yalnız hiza eklenir');
});
test('F2-03 satır tahmini: kısa metin 1 satır, dar kutuda uzun metin çok satır, uzun sözcük kırılarak sayılır', () => {
  assert.equal(V.satirTah('Termal Analiz', 168, 17), 1);
  assert.ok(V.satirTah('Antropojenik ısı üretimi ve evapotranspirasyon kaybı birlikte kent ısısını artırır', 168, 17) >= 4);
  assert.equal(V.satirTah('a\nb\nc', 700, 20), 3, 'satır sonu ayrı satır');
  assert.ok(V.satirTah('x'.repeat(60), 100, 20) >= 6, 'kutudan geniş sözcük kırılır');
});
const v12 = (b) => V.VARY.list[11]('Uygulama adımları süreci', b, {});
const kutular = (out) => out.filter((e) => e.type === 'rect' && e.fill === '#EEF3FF');
test('F2-04 süreç adımları: kutu yüksekliği en uzun adıma göre (150–290), grup içerik alanında dikey ortalı, ok kutu ortasında, yazı ortalı', () => {
  const kisa = v12(['Termal analiz', 'Malzeme seçimi', 'Yeşil altyapı', 'Geometrik düzen']), K = kutular(kisa);
  assert.equal(K.length, 4); assert.ok(K.every((k) => k.h === K[0].h && k.y === K[0].y), 'kardeş kutular eş');
  assert.ok(K[0].h >= 150 && K[0].h < 200, 'kısa etiketli adım kutusu 290 px boş kalmaz: ' + K[0].h);
  const ust = K[0].y - 28, alt = K[0].y + K[0].h; assert.ok(Math.abs((ust + alt) / 2 - 320) <= 1, 'grup (daire + kutu) içerik alanının ortasında');
  const ok = kisa.filter((e) => e.type === 'arrow'); assert.equal(ok.length, 3); ok.forEach((a) => assert.ok(Math.abs(a.y + a.h / 2 - (K[0].y + K[0].h / 2)) <= 1, 'ok kutu ortasında'));
  const yazi = kisa.filter((e) => e.type === 't'); assert.equal(yazi.length, 4); yazi.forEach((t) => { assert.equal(t.va, 'm'); assert.ok(t.y >= K[0].y + 40 && t.y + t.h <= K[0].y + K[0].h, 'yazı kutunun içinde'); });
  const uzun = v12(['Uydu verileriyle termal analiz yapılır ve sıcak noktalar ayrıntılı haritalanır', 'Yüksek albedolu serin malzemeler çatı ve kaldırım yüzeylerinde seçilir', 'Yeşil çatı, park ve sokak ağaçlarıyla altyapı kurulur ve bakımı sürdürülür', 'Hava koridorlarını açan geometrik düzenleme yapılır ve izlenir']);
  const KU = kutular(uzun); assert.ok(KU[0].h > K[0].h && KU[0].h <= 290, 'uzun adım daha uzun kutu, en çok önceki 290');
  assert.ok(KU[0].y + KU[0].h <= 490, 'alt şeride çarpmaz');
});
test('F2-03 tek ana cümle (çeşit 6): kutu yazıya göre (140–230) ve dikey ortalı; iki maddeli çeşit önceki geometride', () => {
  const tek = V.VARY.list[5]('Kohort', ['20,000 — Hypothetical cohort population'], {}), R = tek.filter((e) => e.type === 'rect' && e.w === 820)[0];
  assert.ok(R.h >= 140 && R.h < 230, 'kısa tek cümle 230 px boş kutuda kalmaz: ' + R.h);
  assert.ok(Math.abs(R.y + R.h / 2 - 320) <= 1, 'içerik alanının ortasında');
  const t = tek.filter((e) => e.type === 't')[0]; assert.equal(t.va, 'm'); assert.equal(t.y, R.y + 20); assert.equal(t.h, R.h - 40);
  const iki = V.VARY.list[5]('Kohort', ['Ana fikir burada yazılır.', 'Kısa açıklama satırı.'], {}), R2 = iki.filter((e) => e.type === 'rect' && e.w === 820)[0];
  assert.deepEqual([R2.y, R2.h], [166, 200], 'iki maddeli çeşit değişmedi'); assert.equal(iki.filter((e) => e.type === 't')[0].va, undefined);
});
const KP = (taban) => { const fitTaban = new Map(); KP.son = fitTaban; const tekParca = new Function('return ' + ink.match(/  var tekParca = (function[^\n]+);/)[1])();
  const kp = new Function('fitTaban', 'tekParca', cut('  var kardesPunto = function', '\n  };') + '\n  };return kardesPunto;')(fitTaban, tekParca);
  return { kp, iz: (e, t, s) => fitTaban.set(e, { taban: t, son: s }) }; };
test('F2-02 kardeş gövde punto birliği: aynı tür/asıl punto/genişlik/yükseklik kardeşler en küçüğe iner; farklı genişlik ya da büyütme yok', () => {
  const { kp, iz } = KP(); const g = [20, 18, 20, 20].map((s, i) => E('t', 70 + i * 210, 270, 190, 200, { text: 'kart gövdesi ' + i, size: s }));
  g.forEach((e) => iz(e, 20, e.size)); const dar = E('t', 70, 100, 120, 200, { text: 'farklı genişlik', size: 16 }); iz(dar, 20, 16);
  const sl = { els: g.concat([dar]) }; const n = kp(sl);
  assert.equal(n, 3); assert.deepEqual(g.map((e) => e.size), [18, 18, 18, 18]); assert.equal(dar.size, 16, 'farklı kutu boyu kardeş sayılmaz');
  assert.deepEqual([g[0], g[2], g[3]].map((e) => [KP.son.get(e).kendi, KP.son.get(e).kardes]), [[20, 18], [20, 18], [20, 18]], 'kardeş yüzünden inen gövde kendi puntosunu taşır (yuva denetimi için)');
  assert.equal(KP.son.get(g[1]).kendi, undefined, 'kendi sığdırmasıyla en küçük olan işaretlenmez');
  assert.equal(kp(sl), 0, 'ikinci çağrı değiştirmez');
  const { kp: kp2, iz: iz2 } = KP(); const a = E('ul', 70, 200, 380, 200, { text: 'x\ny', size: 22 }), b = E('ul', 480, 200, 380, 200, { text: 'z', size: 22 }); iz2(a, 26, 22); iz2(b, 26, 22);
  assert.equal(kp2({ els: [a, b] }), 0, 'zaten eşit');
});
test('F2-03 dar gövde kuralı: yalnız dar (<420) kart/kolon gövdesi; kaynakça, adres/formül belirteci ve geniş kutu girmez', () => {
  const tekParca = new Function('return ' + ink.match(/  var tekParca = (function[^\n]+);/)[1])(), kaynakSatir = new Function('return ' + ink.match(/  var kaynakSatir = (function[^\n]+);/)[1])();
  const gd = new Function('tekParca', 'kaynakSatir', cut('  var govdeDar = function', '  var fitEl = function') + ';return govdeDar;')(tekParca, kaynakSatir);
  assert.equal(gd({ type: 't', w: 182, text: 'Michelangelo ve Raphael gibi ustalar figür kompozisyonlarında çığır açtı [3, 4]' }), true);
  assert.equal(gd({ type: 't', w: 700, text: 'geniş kutu' }), false);
  assert.equal(gd({ type: 't', w: 182, text: 'Bkz. https://en.wikipedia.org/wiki/Urban_heat_island' }), false, 'adres bölünebilir');
  assert.equal(gd({ type: 'ul', w: 300, text: '[1] Kaynak a.\n[2] Kaynak b.' }), false, 'kaynakça');
  assert.equal(gd({ type: 'h', w: 182, text: 'Başlık' }), false, 'başlığın kendi ölçüsü var (#95-R3)');
  assert.equal(gd({ type: 't', w: 182, text: 'Gizli', muted: true }), false);
});
const IMOZ = new Function('arr', 'X', 'IM_KAT', 'imKat', cut('  var imOzetSade = function', '  var imOzet = function') + ';return imOzetSade;')(arr, (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])),
  [['sayi', 'Sayısal bilgiler ve birimler'], ['kanit', 'Kaynak ve kanıt tutarlılığı'], ['icerik', 'İçerik ve anlatım']], (g) => ({ UNVERIFIED_NUMBERS: 'sayi', CITATION_MISMATCH: 'kanit', THIN_SLIDE: 'icerik' }[g.x[0].code]));
test('F2-D01 sonuç kartı: kategori başlığı, kritik sayısı görünür, teknik sayım kapalı "Ayrıntılar" içinde; uygulama sonrası çözülen kategori sayılır', () => {
  const P = { liste: [{ k: 'UNVERIFIED_NUMBERS@3', a: 's', pri: 'kritik' }, { k: 'UNVERIFIED_NUMBERS@5', a: 's', pri: 'orta' }, { k: 'CITATION_MISMATCH@4', a: 'k', pri: 'kritik' }, { k: 'THIN_SLIDE@7', a: 'i', pri: 'dusuk' }] };
  const h = IMOZ(P, null, '<p class="im-oz" data-im-ozet>ESKİ KART 4 bulgu</p>', { hazir: 2 }, 4);
  assert.match(h, /<b>3 iyileştirme kategorisi<\/b>/); assert.match(h, /data-im-kritik>2 kritik sorun</, 'kritik sorun küçümsenmez: sayısı görünür');
  assert.match(h, /<details class="im-oz-det" data-im-oz-det><summary>Ayrıntılar · 4 teknik bulgu<\/summary><p class="im-oz" data-im-ozet>ESKİ KART/, 'eski kart (teknik sayım) bütünüyle ayrıntıda');
  assert.ok(!/<details[^>]*open/.test(h), 'ayrıntı kapalı başlar'); assert.match(h, /Düzeltmeler uygulanmaya hazır\./);
  const r = { sonra: [{ k: 'CITATION_MISMATCH@4' }], izDg: [] }, h2 = IMOZ(P, r, '<p>eski</p>', {}, 4);
  assert.match(h2, /<b>2 \/ 3 kategori çözüldü<\/b>/); assert.match(h2, /data-im-kritik>1 kritik sorun</, 'yalnız hâlâ açık olan kritik sayılır');
  assert.match(IMOZ(P, { sonra: [], izDg: [] }, '<p>e</p>', {}, 4), /Bütün kategoriler çözüldü/);
  assert.equal(IMOZ({ liste: [] }, null, 'ESKI', {}, 0), 'ESKI', 'liste yoksa eski kart aynen');
});

/* ---------- B: kaynak sözleşmeleri ---------- */
test('F2-09 çizim ↔ PPTX: dikey hiza tek alandan (e.va); ekranda flex (taşarsa üstten: safe), PPTX valign middle; başlık ve öteki öğeler eskisi gibi', () => {
  assert.match(ink, /if \(e\.va === 'm' && \(e\.type === 't' \|\| e\.type === 'ul'\)\) st \+= ';display:flex;flex-direction:column;justify-content:center;justify-content:safe center';/);
  assert.match(ink, /valign: e\.va === 'm' && !h \? 'middle' : 'top'/);
  assert.equal((ink.match(/va: 'm'/g) || []).length, 3, 'va yalnız üç yerde konur: klasik kısa liste, tek ana cümle, süreç adımı');
});
test('F2-02 kardeş punto birliği fotoğraf yuvasının dar sütun kuralını (#80 L-33) gevşetmez: gövde yalnız kardeşi yüzünden indiyse sütun kendi puntosuyla ölçülür', () => {
  const y = cut('  var yuvaDene = function', '  var gorselSec = function');
  assert.match(y, /if \(e\.w < \(onceW\[e\.id\] \|\| e\.w\) && e\.w < SATIR_EM \* e\.size && hd > 3 \* 1\.25 \* e\.size\) return null;/, '#80 kuralı aynen');
  assert.match(y, /var kz = fitTaban && fitTaban\.get\(e\); if \(kz && kz\.kardes === e\.size && kz\.kendi > e\.size && e\.w < \(onceW\[e\.id\] \|\| e\.w\) && e\.w < SATIR_EM \* kz\.kendi && hd > 3 \* 1\.25 \* e\.size\) return null;/);
  /* gerçek örnek tests/sunum-93-metin.js C-B02 (Rönesans 10): yalnız kardeş birliğiyle 177 px'lik üç sütun 18 px'e inip fotoğrafa yer açıyordu; kural varken klasik liste + fotoğraf kalır */
});
test('F2-03 başlık ölçüsü değişmedi (#95-R3); gövde ölçüsü ayrı işlev, beyaz boşluk daraltılarak ölçer ve stili geri koyar', () => {
  assert.match(ink, /var kir = tekParca\(e\) \? kiriliyorN\(n\) : e\.type === 'h' && sozBolunuyorN\(n, e\.w\);/);
  assert.match(ink, /var sozK = !kir && e\.size > SOZ_MIN && govdeDar\(e\) && sozTasiyorN\(n, e\.w, e\.size\);/); assert.match(ink, /var SOZ_MIN = 15;/);
  assert.match(cut('  var sozTasiyorN = function', '  var fitEl = function'), /if \(r && size && size \* w \/ Math\.max\(sw, w \+ 1\) < SOZ_MIN\) r = false;/, 'okunur puntoda sığamayan sözcük için küçültme istenmez (#79 L30b: 60 px kutuda "Chlorophyll")');
  const f = cut('  var sozTasiyorN = function', '  var fitEl = function');
  assert.match(f, /n\.style\.whiteSpace = 'normal'/); assert.match(f, /n\.style\.overflowWrap = a; n\.style\.wordWrap = b; n\.style\.whiteSpace = c; return r;/);
});
test('F2-D02 öğrenci dili: Acadia penceresi ve rozet; teknik sayı rozetin ayrıntısında kalır; EN karşılıkları var', () => {
  assert.match(ink, /<span class="sxd-eyb">Acadia · sunum asistanı<\/span><h3 id="axau-t">Sunumunu iyileştir<\/h3>/);
  assert.ok(!/Acadia · denetçi<\/span>/.test(ink)); assert.match(ink, /tkBtn\.textContent = e \? 'düzeltilmesi gerekenler var' : 'iyileştirme önerileri var';/);
  ['Sunumunu iyileştir', 'Acadia · sunum asistanı', 'Kanıt ayrıntıları', 'Ayrıntılar · {#} teknik bulgu', '{#} kritik sorun', 'düzeltilmesi gerekenler var'].forEach((k) => assert.ok(ink.indexOf("'" + k + "':") >= 0, 'EN karşılığı: ' + k));
});
test('F2-D03 iddia sayımı kanıt ayrıntısında; çelişki varsa ya da hiç bakılmadıysa açık cümle (başarı gibi görünmez)', () => {
  assert.match(ink, /<details class="im-kz-det" data-im-kz-det><summary>Kanıt ayrıntıları<\/summary>/);
  assert.match(ink, /data-im-kz-celiski/); assert.match(ink, /data-im-kz-yok/); assert.match(ink, /İddialar için kanıt kontrolü henüz yapılmadı\./);
});
test('F2-10 maliyet: Faz 2 düzeni ağ ya da model çağrısı eklemez; fitSlide çağrı sayısı aynı (Paket E ayrı)', () => {
  const f2 = ink.split('\n').filter((l) => /MASTER V3 F2-0[2-4]/.test(l)).join('\n');
  assert.ok(f2.length > 0); assert.ok(!/\bfn\(|fetch\(|functions\.invoke/.test(f2), 'F2 satırlarında çağrı yok');
  const pE = 'yaziFit(y); fitSlide(y);      /* v1.0 Paket E'; assert.equal(ink.split(pE).length, 2); assert.equal(ink.split(pE).join('').split('fitSlide(').length - 1, 5);
});

/* ---------- C: gerçek Chrome ---------- */
let CHROME = null; try { CHROME = require('./_capraz-duzenek.js').CHROME; } catch (e) { CHROME = null; }
test('F2-03 (Chrome) gövde ölçüsü: satır sonu boşluğu taşma değil; dar kutuda uzun sözcük taşma; flex kutusu kısa metni ortalar', () => {
  if (!CHROME || !fs.existsSync(CHROME)) { console.log('  ATLANDI  C (Chrome yok) — geçti sayılmadı'); return; }
  const fn = cut('  var SOZ_MIN = ', '  var fitEl = function'), w = fs.mkdtempSync(path.join(os.tmpdir(), 'v3f2-')), hf = path.join(w, 'a.html');
  fs.writeFileSync(hf, `<!doctype html><html><head><meta charset="utf-8"><style>.e{position:absolute;box-sizing:border-box;line-height:1.25;white-space:pre-wrap;overflow-wrap:break-word;font:17px Arial}</style></head><body><pre id="o"></pre><script>
${fn}
var mk = function (t, w, st) { var n = document.createElement('div'); n.className = 'e'; n.style.width = w + 'px'; n.style.left = '10px'; n.style.top = '40px'; if (st) n.style.cssText += st; n.textContent = t; document.body.appendChild(n); return n; };
var a = mk('Yaz aylarında artan soğutma ihtiyacı, elektrik tüketimini ve karbon salınımını yükseltir.   ', 182);
var b = mk('Michelangelo kompozisyonlarındakiyenilikçiyaklaşım', 120);
var c = mk('kısa', 300, 'height:200px;display:flex;flex-direction:column;justify-content:center;justify-content:safe center');
var d = mk('Chlorophyll', 60, 'font-size:22px'), f = mk('kompozisyonlarındaki', 230, 'font-size:26px');
var r = { bosluk: sozTasiyorN(a, 182, 17), uzun: sozTasiyorN(b, 120), sigmaz: sozTasiyorN(d, 60, 22), sigar: sozTasiyorN(f, 230, 26), stil: a.style.whiteSpace === '' && a.style.overflowWrap === '', orta: Math.round(c.firstChild ? (function(){ var rg = document.createRange(); rg.selectNodeContents(c); var q = rg.getBoundingClientRect(), p = c.getBoundingClientRect(); return (q.top + q.bottom) / 2 - (p.top + p.bottom) / 2; })() : 99) };
document.getElementById('o').textContent = JSON.stringify(r);
</script></body></html>`);
  const out = execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + path.join(w, 'p'), '--allow-file-access-from-files', '--dump-dom', pathToFileURL(hf).href], { encoding: 'utf8', timeout: 60000, stdio: ['ignore', 'pipe', 'ignore'] });
  fs.rmSync(w, { recursive: true, force: true });
  const r = JSON.parse(out.match(/<pre id="o">([^<]*)<\/pre>/)[1].replace(/&quot;/g, '"'));
  assert.equal(r.bosluk, false, 'pre-wrap satır sonu boşluğu sözcük taşması sayılmaz (Kentsel: 17 → 13 px yanlış alarm)');
  assert.equal(r.uzun, true, 'kutudan geniş sözcük taşma sayılır');
  assert.equal(r.stil, true, 'ölçüm stili geri konur');
  assert.equal(r.sigmaz, false, '22 px "Chlorophyll" 60 px kutuya 15 px üstünde sığamaz: küçültülmez, punto korunur');
  assert.equal(r.sigar, true, '26 px uzun sözcük 230 px kutuya birkaç punto küçülerek sığar: küçültme istenir');
  assert.ok(Math.abs(r.orta) <= 1, 'flex kutusunda kısa metin dikey ortada: ' + r.orta);
});

summary();
