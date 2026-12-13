/* #95-R3 §5 — TASARIM KUSURLARI: kapak şeması · sözcük ortası kırılma · kontrast kökü (08.12.2026)

   NEDEN VAR:
     §5.1 (v94 L01) ML kapağındaki yazılı infografik tam sayfa "cover" kırpmasıyla kesiliyor, başlık üstüne biniyordu. Ad kuralı (GOR_SEMA) yazılı
          şemayı adından tanır; adı söylemiyorsa yerleşimden SONRA piksel ölçümü (açık zemin ≥0,3 VE düz yüzey ≥0,5) kapağı yerleşim öncesine döndürür
          ve aynı fotoğrafı kırpmasız yan kutuya koyar. Eşik gerçek v94 medyasıyla ölçüldü (ML kapak 0,39/0,63; 14 fotoğraf ak ≤0,14).
     §5.2 ML 13 "Recommendation/s": scrollWidth tamsayı + 3 px pay 33 px "Recommendations"ı (293–294 px) 290 px kutuda "sığıyor" sayıyordu; çizimde son
          harf alt satıra düşüyordu. Ölçü satır kutularının gerçek sağ kenarıyla yapılır (Range.getClientRects).
     §5.5 (v94 X03) 19 şablon × örnek deste ölçümünde 8 şablonda yazı WCAG altındaydı. temaKur yazı/ikincil yazı/vurgu renklerini şablonun kendi
          tonunda kademeli koyulaştırır/açar (marka kiti dokunulmaz); sonradan LOW_CONTRAST bulgusu kalır (kullanıcının seçtiği renk yine yakalanır).

   NE SINAR (gerçek Chrome, uygulamanın yazı tipi "Dz Kayip"):
     T1 gerçek v94 PPTX medyası (yalnız V94_DIR ile verilen özgün baseline): ML kapağı şema, öteki fotoğraflar değil. Dosyalar ya da `sips` yoksa ATLANDI.
     T2 şema kapak: tam sayfa yerine yan kutu, oran korunur (kırpma yok), künye var, başlıkla çakışma yok; arka plan ölçümü yerleşim öncesine döndürür.
     T3 uzun TR/EN sözcük: yeni ölçü 33 px kırılmayı görür, sığdırma sonrası hiçbir başlık bölünmez; eski ölçü (mutasyon) görmez.
     T4 kontrast: 19 şablonda örnek destede LOW_CONTRAST yok; marka kiti renkleri değişmez; kullanıcı rengi soluksa bulgu yine çıkar.
   NE SINAMAZ: Keynote/PowerPoint çizimi; eşik yeni görsel türlerinde yanlış sınıflayabilir (ölçülemezse hiçbir şey değişmez). */
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), zlib = require('node:zlib'), { execFileSync } = require('node:child_process');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const { CHROME, read, duzenek } = require('./_capraz-duzenek.js');
const ink = read('js/acadex-ink.js');
const SON = '  if (me()) boot();\n\n  })();';
const KANCA = "  window.__X = { ic: function (src) { return eval(src); } };\n";
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };
const kos = (kaynak, govde) => { const Z = duzenek({ ink: kaynak.replace(SON, KANCA + SON) }); govde = govde.replace(/X\.ic\('[\s\S]*?'\)/g, (m) => m.replace(/\n\s*/g, ' '));      /* tek tırnaklı dizgi satır atlayamaz */
  return Z.kos('r3t.html', 'r3t' + Math.random().toString(36).slice(2, 7), Z.sayfa('ok', 1, 0, `await sakin(); var X = window.__X; ${govde}`), ['--virtual-time-budget=90000']).then((r) => { assert.ok(!r.hata, r.hata); return r.o; }).finally(() => Z.temizle()); };
const unzip = (buf) => { const out = {}; let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--; assert.ok(e >= 0, 'ZIP sonu yok'); const n = buf.readUInt16LE(e + 10); let p = buf.readUInt32LE(e + 16);
  for (let i = 0; i < n; i++) { const m = buf.readUInt16LE(p + 10), cs = buf.readUInt32LE(p + 20), fl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), kl = buf.readUInt16LE(p + 32), lo = buf.readUInt32LE(p + 42);
    const ad = buf.toString('utf8', p + 46, p + 46 + fl), lf = buf.readUInt16LE(lo + 26), lx = buf.readUInt16LE(lo + 28), d = buf.subarray(lo + 30 + lf + lx, lo + 30 + lf + lx + cs); out[ad] = m === 8 ? zlib.inflateRawSync(d) : Buffer.from(d); p += 46 + fl + xl + kl; } return out; };

/* ---------- A: kaynak sözleşmesi (Chrome gerekmez) ---------- */
test('A1 ad kuralı ve eşik: yazılı şema adı tam sayfaya konmaz; eşik açık zemin + düz yüzey; ölçüm yalnız https, süre sınırı temizlenir; kapak yerleşimi bekletilmez', () => {
  const ad = new Function(ink.match(/  var GOR_SEMA = [^\n]+/)[0] + ink.match(/  var gorselSemaAd = [^\n]+/)[0] + ';return gorselSemaAd;')();
  assert.equal(ad({ title: 'File:Machine learning algorithms comparison infographic.png' }), true);
  assert.equal(ad({ title: 'Support vector machine diagram' }), true);
  assert.equal(ad({ title: 'Florence Cathedral at dusk', alt: 'dome' }), false);
  assert.equal(ad({ title: 'Solar panel farm aerial' }), false);
  assert.match(ink, /o\.sema = o\.ak >= GOR_SEMA_AK && o\.duz >= GOR_SEMA_DUZ;/);
  assert.match(ink, /var GOR_SEMA_AK = 0\.3, GOR_SEMA_KENAR = 0\.03, GOR_SEMA_DUZ = 0\.5;/);
  assert.match(ink, /if \(!url \|\| !\/\^https:\\\/\\\/\/i\.test\(String\(url\)\)/, 'yalnız uzak görsel ölçülür');
  assert.match(ink, /if \(zt\) clearTimeout\(zt\);/, 'bekleyen zamanlayıcı sanal saati öne çekmez');
  assert.match(ink, /if \(p\.sema \|\| gorselSemaAd\(p\)\) return null;/);
  assert.ok(!/semaIsaretle/.test(ink), 'illustrate yanıtı piksel ölçümünü beklemez (belirlenimcilik: gorsel-yuva G13)');
});

/* ---------- T1: gerçek v94 medyası ---------- */
/* Masaüstü aynı adda yeni canlı çıktı deste alabilir; eski v94 baseline ile karışmaması için yalnız açık V94_DIR kullanılır. */
const V94 = process.env.V94_DIR || null;
const SIPS = ['/usr/bin/sips'].find((p) => fs.existsSync(p));
const medya = (() => { if (!SIPS || !V94 || !fs.existsSync(V94)) return null;
  const P = fs.readdirSync(V94).filter((f) => /\.pptx$/i.test(f) && /^(Bilimsel Makaleden|Financial Ratios|Interpreting Medical|Makine Öğrenmesi|Rönesans Sanatının|Türkiye'de Güneş)/.test(f)); if (P.length < 6) return null;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'r3t-')), L = [];
  P.forEach((f) => { const Z = unzip(fs.readFileSync(path.join(V94, f))), r1 = String(Z['ppt/slides/_rels/slide1.xml.rels'] || ''), kapak = (r1.match(/Target="\.\.\/media\/([^"]+)"/) || [])[1] || '';
    Object.keys(Z).filter((k) => /^ppt\/media\/[^/]+\.jpe?g$/i.test(k)).forEach((k) => { const ad = path.basename(k), g = path.join(tmp, f.slice(0, 6).replace(/\W/g, '_') + '-' + ad);
      fs.writeFileSync(g, Z[k]); try { execFileSync(SIPS, ['-Z', '320', g], { stdio: 'ignore' }); } catch (e) { return; }
      L.push({ ad: f.slice(0, 12) + '/' + ad, mlKapak: /^Makine/.test(f) && ad === kapak, b64: fs.readFileSync(g).toString('base64') }); }); });
  fs.rmSync(tmp, { recursive: true, force: true }); return L.length ? L : null; })();

const BLOB = 'var bl = function (b64) { var s = atob(b64), a = new Uint8Array(s.length); for (var q = 0; q < s.length; q++) a[q] = s.charCodeAt(q); return new Blob([a], { type: "image/jpeg" }); };';

if (!CHROME) console.log('  ATLANDI  T1–T4: Chrome yok (gecti sayilmadi)');
else {
  const ML = medya && medya.find((m) => m.mlKapak);
  const govde = `${BLOB} var L = ${JSON.stringify(medya ? medya.map((m) => [m.ad, m.mlKapak, m.b64]) : [])}; R.o = { t1: [], t2: null, t3: null, t4: null };
    for (var i = 0; i < L.length; i++) { var o = await X.ic('gorselSemaBlob')(bl(L[i][2])); R.o.t1.push([L[i][0], L[i][1], o]); }
    /* T2: şema kapak → yan kutu; arka plan ölçümü (gerçek ML kapağı varsa) yerleşim öncesine döndürür */
    R.o.t2 = X.ic('(function () { var mk = function () { var els = LAY.cover.f("Makine Öğrenmesi Algoritmalarının Akademik Karşılaştırması", [], {}); els.forEach(function (e, k) { e.id = "c" + k; }); return { id: "c", lay: "cover", notes: "", els: els }; };
      var p = function (ek) { return Object.assign({ w: 1280, h: 989, large: "https://img.test/a.jpg", thumb: "https://img.test/a.jpg", title: "Machine learning overview", credit: "Wikimedia Commons", lisans: "CC BY 4.0", src: "https://commons.wikimedia.org/x" }, ek || {}); };
      var oz = function (sl) { var im = sl.els.filter(function (e) { return e.type === "img"; })[0], h = sl.els.filter(function (e) { return e.type === "h"; })[0], cr = sl.els.filter(function (e) { return e.type === "t" && e.y > (im ? im.y + im.h - 2 : 0) && String(e.text || "").trim().length > 3; })[0];
        var cak = im && h && !(h.x + h.w <= im.x || im.x + im.w <= h.x || h.y + h.h <= im.y || im.y + im.h <= h.y); return im ? { x: im.x, y: im.y, w: im.w, h: im.h, oran: Math.round(im.w / im.h * 1000) / 1000, tam: im.w >= 900, kunye: !!cr, cakisma: !!cak } : null; };
      var a = mk(); deck = { id: "k", title: "T", lang: "tr", cur: 0, slides: [a] }; placePhoto(a, p({ sema: 1 }), "kapak", "tam");
      var b = mk(); deck = { id: "k", title: "T", lang: "tr", cur: 0, slides: [b] }; placePhoto(b, p({ title: "Photo" }), "kapak", "tam");
      var c = mk(); deck = { id: "k", title: "T", lang: "tr", cur: 0, slides: [c] }; placePhoto(c, p({ title: "Support vector machine diagram" }), "kapak", "tam");
      window.__c2 = mk(); window.__p2 = p({ title: "Photo" }); deck = { id: "k", title: "T", lang: "tr", cur: 0, slides: [window.__c2] }; placePhoto(window.__c2, window.__p2, "kapak", "tam");
      return { sema: oz(a), foto: oz(b), ad: oz(c), once: oz(window.__c2) }; })()');
    ${ML ? `R.o.t2.sonra = await X.ic('kapakSemaDene')(X.ic('window.__c2'), X.ic('window.__p2'), "kapak", bl(${JSON.stringify(ML.b64)})); R.o.t2.sonraOz = X.ic('(function () { var sl = window.__c2, im = sl.els.filter(function (e) { return e.type === "img"; })[0]; return im ? { w: im.w, h: im.h, oran: Math.round(im.w / im.h * 1000) / 1000, n: sl.els.filter(function (e) { return e.type === "img"; }).length, olc: window.__p2.semaOlc } : null; })()');` : ''}
    /* T3: uzun sözcük — uygulamanın çizim yolu (VARY.list[8], 290 px başlık kutusu) */
    S.temaSec(TEMA); await sakin();
    var W = ["Recommendations", "Internationalization", "Uluslararasılaştırma Önerileri", "Sürdürülebilirlik", "Karşılaştırmalı Değerlendirme", "Characteristics"], t3 = [];
    for (var j = 0; j < W.length; j++) { X.ic('deck = { id: "k", title: "T", lang: "en", cur: 1, slides: [{ id: "c", lay: "cover", els: [] }, { id: "s", lay: "list", v: 9, notes: "", els: [] }] }; 1');
      X.ic('var sl = deck.slides[1]; sl.els = VARY.list[8](' + JSON.stringify(W[j]) + ', ["Start with a simple baseline before an SVM", "Tune C and kernel parameters with cross-validation", "Report variance and class-wise metrics with accuracy [4]"]) || []; sl.els.forEach(function (e, k) { e.id = "e" + k; }); 1');
      t3.push(X.ic('(function () { var sl = deck.slides[1], h = sl.els.filter(function (e) { return e.type === "h"; })[0]; if (!h) return null; var olc = function (sz) { var s0 = h.size; h.size = sz; fitKutu(sl); fitBox.innerHTML = elHTML(h, false); var nn = fitBox.firstChild; nn.style.height = "auto"; nn.style.fontWeight = "800"; var k = sozBolunuyorN(nn, h.w); fitBox.innerHTML = ""; h.size = s0; return k; };
        var k33 = olc(33); fitEl(h); return [' + JSON.stringify(W[j]) + ', h.w, k33, h.size, olc(h.size)]; })()')); }
    R.o.t3 = t3;
    /* bağımsız doğru: overflow-wrap:break-word ile tek sözcüğün satır kutusu sayısı (>1 = harf ortasından bölündü); 30–36 px, çeyrek adım */
    R.o.t3b = X.ic('(function () { var sl = deck.slides[1], h = sl.els.filter(function (e) { return e.type === "h"; })[0], out = []; h.text = "Recommendations"; for (var sz = 30; sz <= 36; sz += 0.25) { h.size = sz; fitKutu(sl); fitBox.innerHTML = elHTML(h, false); var nn = fitBox.firstChild; nn.style.height = "auto";
      nn.style.overflowWrap = "break-word"; var rg = document.createRange(); rg.selectNodeContents(nn); var tops = {}; Array.prototype.forEach.call(rg.getClientRects(), function (r) { if (r.width > 0) tops[Math.round(r.top)] = 1; }); var dogru = Object.keys(tops).length > 1;
      var yeni = sozBolunuyorN(nn, h.w); nn.style.overflowWrap = "normal"; var eski = nn.scrollWidth > h.w + 3; fitBox.innerHTML = ""; out.push([sz, dogru, yeni, eski]); } return out; })()');
    /* T4: kontrast — 19 şablon × kapak/liste çeşitleri/sayı/kaynakça/kapanış */
    R.o.t4 = X.ic('(function () { var b3 = ["Start with a simple baseline", "Tune C with cross-validation", "Report variance and metrics [4]"], mk = function (lay, els, v) { els.forEach(function (e, k) { e.id = lay + (v || 0) + "_" + k; }); return { id: "s" + lay + (v || 0), lay: lay, v: v, notes: "", els: els }; };
      var SL = [mk("cover", LAY.cover.f("Support Vector Machines", [], {})), mk("list", LAY.list.f("Kernel choices", b3)), mk("stat", LAY.stat.f("Key figures", ["91% — accuracy", "0.88 — F1"], {})), mk("refs", LAY.list.f("References", ["[1] A. (2020). Title. https://example.org/a"])), mk("end", LAY.end.f("", []))];
      for (var v = 0; v < VARY.list.length; v++) { var e2 = VARY.list[v]("Kernel choices", b3); if (e2) SL.push(mk("list", e2, v + 1)); }
      var out = { tema: TEMALAR.length, kotu: [] }; TEMALAR.forEach(function (T) { deck = { id: "k", title: "T", lang: "en", cur: 0, slides: JSON.parse(JSON.stringify(SL)), tema: temaKur(T.def || T) };
        qaGorunum(deck).filter(function (x) { return x.code === "LOW_CONTRAST"; }).forEach(function (x) { out.kotu.push(T.id + "@" + x.slide + ":" + x.why); }); });
      var mkT = temaKur({ id: "mk", bg: "#FFFFFF", ink: "#9A9A9A", head: "#BBBBBB", acc: "#FFD400", mk: "kit" }); out.marka = [mkT.ink, mkT.head, mkT.acc];
      var T0 = TEMALAR[0]; deck = { id: "k", title: "T", lang: "en", cur: 0, slides: JSON.parse(JSON.stringify(SL.slice(1, 2))), tema: temaKur(T0.def || T0) }; deck.slides[0].els.forEach(function (e) { if (e.type === "ul") e.color = "#E6E6E6"; });
      out.elle = qaGorunum(deck).filter(function (x) { return x.code === "LOW_CONTRAST"; }).length; return out; })()');`;
  const SONUC = kos(ink, govde);
  const ESKI = kos(degis(ink, "    if (!r && typeof document !== 'undefined' && document.createRange && n.getBoundingClientRect) {", '    if (false) {'), govde.replace(/\/\* T4[\s\S]*$/, '')).catch((e) => ({ hata: String(e) }));      /* eski ölçü: yalnız scrollWidth + 3 px */
  const ESKI_K = kos(degis(degis(degis(ink, '    if (!o.mk) ink = kYap(ink, 6);', ''), "soft: def.soft || (o.mk ? mix(ink, bg, .36) : kYap(mix(ink, bg, .36), 4.8)), line:", 'soft: def.soft || mix(ink, bg, .36), line:'),
    "    if (!o.mk) for (var qa = 0; qa < 12 &&", '    if (false) for (var qa = 0; qa < 12 &&'), govde.replace(/\/\* T3[\s\S]*?\/\* T4/, '/* T4')).catch((e) => ({ hata: String(e) }));

  if (!medya) console.log('  ATLANDI  T1 (gerçek v94 medyası): ' + V94 + ' altında 6 v94 PPTX ya da sips yok — V94_DIR ile verin. Gecti sayilmadi.');
  else test('T1 (§5.1 L01) gerçek v94 medyası: ML kapağındaki infografik şema sayılır, öteki ' + (medya.length - 1) + ' fotoğraf sayılmaz', async () => {
    const o = await SONUC; const ml = o.t1.filter((x) => x[1]); assert.equal(ml.length, 1, 'ML kapağı bulundu');
    assert.equal(ml[0][2].sema, true, JSON.stringify(ml[0])); assert.ok(ml[0][2].ak >= 0.3 && ml[0][2].duz >= 0.5);
    const yanlis = o.t1.filter((x) => !x[1] && x[2] && x[2].sema); assert.deepEqual(yanlis.map((x) => x[0]), [], 'fotoğraf şema sayıldı');
    assert.ok(o.t1.every((x) => x[2]), 'her görsel ölçüldü');
  });

  test('T2 (§5.1) şema kapak tam sayfa kırpılmaz: yan kutu, oran 1280/989 korunur, künye var, başlıkla çakışma yok; adı şema söyleyen de aynı; düz fotoğraf tam sayfa kalır' + (ML ? '; yerleşimden sonra gerçek ML kapağı ölçülünce kapak yan kutuya döner' : ''), async () => {
    const t = (await SONUC).t2, or = Math.round(1280 / 989 * 1000) / 1000;
    for (const k of ['sema', 'ad']) { const x = t[k]; assert.ok(x, k); assert.equal(x.tam, false, k + ' tam sayfa'); assert.ok(Math.abs(x.oran - or) <= 0.02, k + ' oran ' + x.oran); assert.equal(x.kunye, true, k + ' künye'); assert.equal(x.cakisma, false, k + ' başlıkla çakışma'); }
    assert.equal(t.foto.tam, true, 'düz fotoğraf tam sayfa kapak olarak kalır'); assert.equal(t.once.tam, true);
    if (ML) { assert.equal(t.sonra, true, 'arka plan ölçümü kapağı değiştirmedi'); assert.equal(t.sonraOz.n, 1, 'tek görsel'); assert.ok(t.sonraOz.w < 900 && Math.abs(t.sonraOz.oran - or) <= 0.02, JSON.stringify(t.sonraOz)); }
    else console.log('  not: T2 arka plan ölçümü gerçek ML kapağı olmadan sınanmadı (ATLANDI, gecti sayilmadi)');
  });

  test('T3 (§5.2) uzun TR/EN sözcük: 33 px "Recommendations" 290 px kutuda kırılma sayılır; sığdırmadan sonra hiçbir başlık bölünmez; eski ölçü (scrollWidth + 3 px) kırılmayı görmez', async () => {
    const o = await SONUC, t3 = o.t3; assert.equal(t3.length, 6);
    const rec = t3[0]; assert.equal(rec[0], 'Recommendations'); assert.equal(rec[1], 290); assert.equal(rec[2], true, '33 px kırılma ölçülmedi: ' + JSON.stringify(rec));
    t3.forEach((x) => { assert.equal(x[4], false, x[0] + ' sığdırma sonrası bölünüyor: ' + JSON.stringify(x)); assert.ok(x[3] >= 24, x[0] + ' okunmaz punto ' + x[3]); });
    const yanlis = o.t3b.filter((x) => x[1] !== x[2]); assert.deepEqual(yanlis, [], 'yeni ölçü bağımsız doğruyla ayrışıyor');
    const acik = o.t3b.filter((x) => x[1] !== x[3]); assert.ok(acik.length >= 1, 'eski ölçünün açığı bu ortamda görülmedi: ' + JSON.stringify(o.t3b));
    console.log('        eski ölçünün kaçırdığı boylar: ' + acik.map((x) => x[0] + ' px').join(', '));
    const e = await ESKI; assert.ok(!e.hata, e.hata); assert.ok(e.t3b.some((x) => x[1] !== x[2]), 'mutasyon ısırmıyor');
  });

  test('T4 (§5.5 X03) kontrast kökü: 19 şablonda örnek destede LOW_CONTRAST yok; marka kiti renkleri değişmez; kullanıcının soluk rengi yine bulgu; kök düzeltme kalkınca bulgu döner', async () => {
    const t = (await SONUC).t4; assert.ok(t.tema >= 19, 'şablon sayısı ' + t.tema); assert.deepEqual(t.kotu, []);
    assert.deepEqual(t.marka, ['#9A9A9A', '#BBBBBB', '#FFD400'], 'marka kiti'); assert.ok(t.elle >= 1, 'sonradan bulgu kalktı');
    const e = await ESKI_K; assert.ok(!e.hata, e.hata); assert.ok(e.t4.kotu.length >= 10, 'mutasyon ısırmıyor: ' + e.t4.kotu.length);
  });
}

summary();
