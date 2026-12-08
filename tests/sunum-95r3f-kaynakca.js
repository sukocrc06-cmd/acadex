/* ==========================================================================
   ACADEX — #95-R3-FINAL §3: KAYNAKÇA OKUNABİLİRLİĞİ (tests/sunum-95r3f-kaynakca.js)

   NEDEN VAR (08.12.2026): R3'te Medical'in 8 uzun kaynağı (gerçek #93 Medical künyeleri, tests/fixtures/sunum-93-medical.json)
   ancak en küçük puntoda (13 px ≈ 9,75 pt) sığıyordu. Ölçüm (gerçek Chrome, fitEl): satırı uzun ADRES bölüyor; yazar alanını kısaltmak
   hiç kazandırmadı. Kazanç madde arası boşluktan (.45em → .2em) ve kutunun ~%5 büyümesinden geldi → 15 px. Künye, [n], tam adres,
   bağlantı aynen; asetat eklenmez. Gerçek sınır: ≥10 uzun künye tek asetata en küçük puntoda da sığmaz → teknik denetim TEXT_OVERFLOW.
   Çizim yolu gerçek: refsSatir → LAY.refs → fitEl → elHTML (.sx-refs CSS) → teknikGeo/overflows. PPTX aralığı REFS_ARA.
   Chrome yoksa C bölümü ATLANDI (GEÇTİ sayılmaz).
   ========================================================================== */
'use strict';

const assert = require('node:assert/strict');
const { makeRunner } = require('./_ts-extract.js');
const { read, CHROME, duzenek } = require('./_capraz-duzenek.js');

const ink = read('js/acadex-ink.js'), css = read('css/acadex-ink.css');
const { test, summary } = makeRunner();
const SON = '  if (me()) boot();\n\n  })();', KANCA = "  window.__X = { ic: function (src) { return eval(src); } };\n";
const degis = (src, a, b) => { assert.equal(src.split(a).length, 2, 'mutasyon tek yerde: ' + a.slice(0, 70)); return src.split(a).join(b); };
const MED = require('./fixtures/sunum-93-medical.json').sunucu.sources.map((x) => ({ apa: x.apa, url: x.url }));
const ML = require('./fixtures/sunum-95r2-ml.json').sunucu.sources.map((x) => ({ apa: x.apa, url: x.url }));      /* ML destesinin kendi 5 kaynağı */
const YOGUN = MED.concat(MED.slice(0, 4).map((x, i) => ({ apa: x.apa.replace(/\(n\.d\.\)|\(\d{4}\)/, '(20' + (10 + i) + ')'), url: x.url + '?v=' + i })));

/* ---------- A: kaynak sözleşmesi ---------- */
test('A1 kutu ve aralık: refs kutusu 70,138 850×380 (alt bilgi satırına inmez); CSS .sx-refs li .2em; PPTX kaynakça paragraf aralığı REFS_ARA (öteki listeler .45)', () => {
  assert.match(ink, /LAY\.refs = \{ l: 'kaynakça', f: function \(t, b\) \{ b = b \|\| \[\]; return head\(t\)\.concat\(\[E\('ul', 70, 138, 850, 380,/);
  assert.match(ink, /var REFS_ARA = 0\.2;/);
  assert.ok(ink.includes('paraSpaceAfter: Math.round(up * (kaynakSatir(e.text) ? REFS_ARA : 0.45) * 100) / 100'));
  assert.ok(css.includes('.sx-refs li{display:grid;grid-template-columns:auto 1fr;gap:.35em;overflow-wrap:anywhere;margin:0 0 .2em}'));
  assert.ok(138 + 380 <= 518, 'alt bilgi (y 506) önceki gibi');
});

const RS = (() => { const i = ink.indexOf('  var refsSatir = function (srcs) {'), j = ink.indexOf('\n  };\n', i); return new Function(ink.slice(i, j + 5) + ';return refsSatir;')(); })();
test('B1 refsSatir: kısa kaynakça (≤1400 harf) aynen; uzun kaynakçada yalnız yazar yerindeki ALAN ADI düşer (adresle aynıysa); gerçek yazar, farklı alan adı, kurum adı kısaltılmaz; [n] ve tam adres hep kalır', () => {
  assert.deepEqual(RS(ML), ML.map((x, i) => '[' + (i + 1) + '] ' + x.apa), 'kısa (ML) aynen');
  const uzun = (a) => RS(MED.concat([{ apa: a, url: '' }]));
  const yazarli = 'Smith, J., & Lee, K. (2021). Screening accuracy in practice. Journal of Tests, 4(2), 10–20. https://doi.org/10.1000/xyz123';
  assert.equal(uzun(yazarli)[8], '[9] ' + yazarli, 'gerçek yazar korunur');
  const baska = 'example.org. (2020). Other site title. https://www.cdc.gov/screening/index.html';
  assert.equal(uzun(baska)[8], '[9] ' + baska, 'alan adı adresle aynı değilse dokunulmaz');
  const alt = 'nih.gov. (2019). Subdomain page. https://pmc.ncbi.nlm.nih.gov/articles/PMC1';
  assert.equal(uzun(alt)[8], '[9] Subdomain page. (2019). https://pmc.ncbi.nlm.nih.gov/articles/PMC1', 'alt alan adı eşleşir');
  RS(MED).forEach((l, i) => { assert.ok(l.startsWith('[' + (i + 1) + '] ')); assert.ok(l.endsWith(MED[i].url), 'tam adres sonda ' + (i + 1)); });
});

const govde = `await sakin(); var X = window.__X;
  R.o = X.ic('(function (G) { var out = {}; Object.keys(G).forEach(function (k) { var b = refsSatir(G[k]), els = LAY.refs.f("References", b); els.forEach(function (e, i) { e.id = "r" + i; });
    var s = { id: "r", lay: "refs", notes: "", els: els }; deck = { id: "k", title: "T", lang: "en", cur: 0, slides: [{ id: "c", lay: "cover", els: [] }, s] }; var u = els.filter(function (e) { return e.type === "ul"; })[0], s0 = u.size;
    fitKutu(s); fitEl(u); fitBox.innerHTML = elHTML(u, false); var n = fitBox.firstChild; n.style.height = "auto"; n.style.overflow = "visible"; var li = n.querySelectorAll("li"), metin = Array.prototype.map.call(li, function (x) { return x.textContent; });
    var yuk = n.scrollHeight; fitBox.innerHTML = ""; var bul = []; teknikGeo(s, 1, s.els, function (c, a, b, id) { bul.push(c); });
    out[k] = { satir: b, s0: s0, size: u.size, yuk: yuk, h: u.h, li: metin, bulgu: bul }; }); return out; })')(${JSON.stringify({ medical: MED, ml: ML, yogun: YOGUN })});`;
const kos = (kaynak) => { const Z = duzenek({ ink: kaynak.replace(SON, KANCA + SON) }); const g = govde.replace(/X\.ic\('[\s\S]*?'\)/g, (m) => m.replace(/\n\s*/g, ' '));
  return Z.kos('kb.html', 'kb' + Math.random().toString(36).slice(2, 7), Z.sayfa('ok', 1, 0, g), ['--virtual-time-budget=60000']).then((r) => { assert.ok(!r.hata, r.hata); return r.o; }).finally(() => Z.temizle()); };

if (!CHROME) console.log('  ATLANDI  C1–C3: Chrome yok (gecti sayilmadi)');
else {
  const YENI = kos(ink);
  const ESKI = kos(degis(degis(degis(ink, "E('ul', 70, 138, 850, 380, b.length ?", "E('ul', 70, 146, 820, 370, b.length ?"), "        return host === h || host.slice(-(h.length + 1)) === '.' + h ? n + ' ' + ad + '. ' + y + '. ' + u : m; }); });", "        return m; }); });"), 'var REFS_ARA = 0.2;', 'var REFS_ARA = 0.45;')
    .replace('</head>', '<style>:is(#acadexsunum-view.axu,#axu-layer) .sx-refs li{grid-template-columns:2.4em 1fr;margin:0 0 .45em}</style></head>'));
  test('C1 Medical 8 uzun kaynak (gerçek #93 künyeleri): gerçek çizimde ≥15 px, kutuya sığar, TEXT_OVERFLOW yok; her [n], başlık ve TAM adres görünür', async () => {
    const o = (await YENI).medical; assert.ok(o.size >= 15, 'punto ' + o.size); assert.ok(o.yuk <= o.h + 3, o.yuk + ' > ' + o.h); assert.ok(!o.bulgu.includes('TEXT_OVERFLOW'), o.bulgu.join(','));
    assert.equal(o.li.length, 8); MED.forEach((x, i) => { assert.ok(o.li[i].startsWith('[' + (i + 1) + ']'), 'numara ' + (i + 1)); assert.ok(o.li[i].includes(x.url), 'tam adres ' + (i + 1)); });
    /* kompakt künye: yazar yerindeki alan adı düşer, başlık + yıl + tam adres kalır (alan adı adreste görünür) */
    MED.forEach((x, i) => { const bas = x.apa.match(/^[a-z0-9.-]+\.[a-z]{2,}\. \(([^)]+)\)\. (.+?)\. Retrieved/i); assert.ok(bas, 'künye biçimi ' + (i + 1));
      assert.ok(o.li[i].includes(bas[2]) && o.li[i].includes('(' + bas[1] + ')'), 'başlık ve yıl ' + (i + 1)); assert.ok(!/Retrieved/.test(o.li[i])); });
    assert.ok(!o.li[0].includes('medschool.lsuhsc.edu. (n.d.)'), 'yazar yerinde alan adı yok');
  });
  test('C2 ML 5 kaynak büyük kalır (20 px; R3 kazanımı); yoğun karşı örnek (12 uzun künye): en küçük puntoda (13) da sığmaz → TEXT_OVERFLOW (sessiz kırpma ya da gizli künye yok, 12 satır da yazılı)', async () => {
    const o = await YENI; assert.equal(o.ml.size, 20);
    assert.equal(o.yogun.size, 13); assert.ok(o.yogun.yuk > o.yogun.h + 3); assert.ok(o.yogun.bulgu.includes('TEXT_OVERFLOW'), o.yogun.bulgu.join(',')); assert.equal(o.yogun.li.length, 12);
  });
  test('C3 önce/sonra (mutasyon: R3 kutusu + .45em aralık): Medical 13 px\'e döner (test ısırıyor)', async () => {
    const e = await ESKI, y = await YENI; assert.equal(e.medical.size, 13, JSON.stringify(e.medical.size)); assert.ok(y.medical.size > e.medical.size);
  });
}

summary();
