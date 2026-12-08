/* #95-R2 §10 tasarım: finans formül listesi → formül tablosu (kayıpsız), grafik birimi başlığa eklenmez (eksen başlığında), UNLABELED_CHART c.unit'i etiket sayar.
   Pozitif + karşı örnek + mutasyon. Ağ/model yok. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { makeRunner } = require('./_ts-extract.js');
const { test, summary } = makeRunner();
const INK = fs.readFileSync(path.join(__dirname, '..', 'js/acadex-ink.js'), 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b, s = INK) => { const i = s.indexOf(a); assert.ok(i >= 0, a.slice(0, 50)); const j = s.indexOf(b, i + a.length); assert.ok(j > i, b.slice(0, 50)); return s.slice(i, j); };
const arr = (x) => (Array.isArray(x) ? x : []);
const FM_SRC = cut('  var FM_SAT = ', '  var fromLegacy = function');
const kur = (src) => new Function('arr', src + ';return { fmSatir, fmFormulTablo };')(arr);
const F = kur(FM_SRC);
const L = (b, o) => Object.assign({ t: 'Temel formüller', k: 'list', b, pv: b.map(() => [1]), warnI: [], plan: { id: 'p5', tur: 'list', neden: 'model' } }, o || {});

test('T1 finans formül listesi tabloya geçer: her madde bir satır, metin aynen, atıf açıklamada, plan kimliği ve nedeni aynı', () => {
  const b = ['NPV = Σ CF_t / (1 + r)^t − C0: projenin bugünkü değer cinsinden net katkısı [2]', 'ROI = (Kazanç − Maliyet) / Maliyet: yatırımın getirisi [1]', 'Katkı payı = Fiyat − Değişken maliyet; birim başına sabit gideri karşılayan tutar'];
  const S = [L(b)]; assert.equal(F.fmFormulTablo(S, false), 1);
  const s = S[0]; assert.equal(s.k, 'table'); assert.deepEqual(s.data.headers, ['Formül', 'Ne anlatır']);
  assert.deepEqual(s.data.rows, [['NPV = Σ CF_t / (1 + r)^t − C0', 'projenin bugünkü değer cinsinden net katkısı [2]'], ['ROI = (Kazanç − Maliyet) / Maliyet', 'yatırımın getirisi [1]'], ['Katkı payı = Fiyat − Değişken maliyet', 'birim başına sabit gideri karşılayan tutar']]);
  assert.deepEqual(s.pvR, [[1], [1], [1]], 'köken satıra taşınır'); assert.deepEqual(s.b, []);
  assert.deepEqual([s.plan.id, s.plan.neden, s.plan.bicim], ['p5', 'model', 'formul']);
  const birlesik = s.data.rows.map((r) => r.filter(Boolean).join(': ')).join(' ').replace(/[:;]/g, '');
  b.forEach((x) => x.replace(/[:;]/g, '').split(/\s+/).forEach((w) => assert.ok(birlesik.includes(w), 'sözcük kaybolmaz: ' + w)));
  const E = [L(['Margin = (Revenue − COGS) / Revenue — share of revenue kept after direct costs', 'EBITDA = EBIT + D&A'])]; F.fmFormulTablo(E, true);
  assert.deepEqual(E[0].data.headers, ['Formula', 'What it shows']); assert.deepEqual(E[0].data.rows[1], ['EBITDA = EBIT + D&A', '']);
});
test('T2 eksi işareti olarak tire ayırıcı sayılmaz (ardından ≥3 sözcük yoksa)', () => {
  assert.deepEqual(F.fmSatir('NPV = Σ CF/(1+r)^t – C0'), { f: 'NPV = Σ CF/(1+r)^t – C0', ac: '' });
  assert.equal(F.fmSatir('Kâr = Gelir – Gider – Vergi gibi kalemler toplamı'), null, 'belirsiz ayrımda ifade işlemsiz kalır → formül sayılmaz (güvenli ret, liste dönüşmez)');
});
test('T3 karşı örnekler: dönüşmez', () => {
  const S = [
    L(['NPV = Σ CF_t / (1 + r)^t − C0', 'Yatırım kararı NPV pozitifse verilir']),      /* bir madde formül değil */
    L(['NPV = Σ CF_t / (1 + r)^t − C0']),      /* tek formül */
    L(['Hedef = büyüme', 'Amaç = kârlılık']),      /* işlemsiz "=" formül değil */
    L(['NPV = A − B', 'IRR = r : NPV(r) = 0'], { warnI: [1] }),      /* uyarılı madde */
    L(['A = b + c', 'B = c + d', 'C = d + e', 'D = e + f', 'E = f + g', 'F = g + h', 'G = h + i']),      /* ≥7 madde */
    Object.assign(L(['A = b + c', 'B = c + d']), { k: 'two' }),
    L(['Bu cümlede bir eşitlik var. Sonra = işareti gelir + bir şey', 'X = y + z']),
  ];
  assert.equal(F.fmFormulTablo(S, false), 0); S.forEach((s, i) => assert.notEqual(s.k, 'table', 'karşı örnek ' + i));
});
test('T4 bağlantı: basım akışında ritimKur\'dan önce çağrılır ve kullanıcıya söylenir', () => {
  assert.match(INK, /fmz = fmFormulTablo\(strips, curLang\(\) === 'en'\), rz = ritimKur\(strips/);
  assert.match(INK, /if \(fmz\) extra\.push\(fmz \+ ' formül listesi okunur formül tablosuna geçirildi \(metin aynen\)'\)/);
});
test('T5 grafik birimi başlığa eklenmez ama kaybolmaz: data.unit eksen başlığında çizilir; UNLABELED_CHART c.unit/seri birimini etiket sayar', () => {
  const fr = cut('  var fromResearch = function (d) {', '  /* akıllı düzen:');
  assert.ok(!/s\.t \+= ' \(' \+ un \+ '\)'/.test(fr), 'başlığa birim eklenmez');
  assert.match(fr, /if \(x\.chart\.unit\) s\.data\.unit = txt\(x\.chart\.unit\)/);
  assert.match(INK, /if \(CS\.birim\) out \+= '<text data-birim/);
  const r = INK.match(/x\.ch\.forEach\(function \(e\) \{ var c = e\.chart \|\| \{\}; if \(!QK_BIRIM\.test\(\[x\.t, String\(c\.unit \|\| ''\)\]/); assert.ok(r, 'c.unit denetimde');
});
test('T6 mutasyonlar ısırır', () => {
  const m1 = kur(FM_SRC.replace("if (R.some(function (r) { return !r; })) return;", 'R = R.filter(Boolean);')); const S = [L(['NPV = A − B', 'IRR = r + 0', 'Yatırım kararı NPV pozitifse verilir'])];
  m1.fmFormulTablo(S, false); assert.equal(S[0].k, 'table', 'karışık liste kuralı kalkınca formül olmayan madde sessizce düşer (mutasyon ısırır)'); assert.equal(S[0].data.rows.length, 2);
  const S0 = [L(['NPV = A − B', 'IRR = r + 0', 'Yatırım kararı NPV pozitifse verilir'])]; F.fmFormulTablo(S0, false); assert.equal(S0[0].k, 'list', 'gerçek kod: dönüşmez');
  const m2 = kur(FM_SRC.replace(/if \(!\/\[\+[^\n]*\n/, '\n')); const S2 = [L(['Hedef = büyüme', 'Amaç = kârlılık'])];
  m2.fmFormulTablo(S2, false); assert.equal(S2[0].k, 'table', 'işlem şartı kalkınca işlemsiz eşitlik de dönüşüyor (mutasyon ısırır)');
  const m3 = kur(FM_SRC.replace("(/^\\p{L}/u.test(kal) && kal.split(/\\s+/).length >= 3)", 'true'));
  assert.notDeepEqual(m3.fmSatir('NPV = Σ CF/(1+r)^t – C0'), F.fmSatir('NPV = Σ CF/(1+r)^t – C0'), 'tire kuralı kalkınca eksi işareti ayırıcı olur');
});
test('T7 grafik ekseni yuvarlak adım: 0–97,2 → 0/25/50/75; −15–120 → 0/50/100; aralık/4 değil; tek değerde 0..max', () => {
  const satir = INK.match(/      var adm = \(function \(\) \{[^\n]+/)[0];
  const A = (min, max) => new Function('min', 'max', 'span', satir + 'return adm;')(min, max, (max - min) || 1);
  assert.deepEqual(A(0, 97.2), [0, 25, 50, 75]);
  assert.deepEqual(A(-15, 120), [0, 50, 100]);
  assert.deepEqual(A(0, 16105), [0, 5000, 10000, 15000]);
  assert.deepEqual(A(0, 1), [0, 0.25, 0.5, 0.75, 1]);
  A(0, 97.2).forEach((v) => assert.ok(!/\.\d{2,}/.test(String(v)), 'yuvarlak: ' + v));
  assert.match(INK, /for \(var g = 0; g <= \(adm \? adm\.length - 1 : 4\); g\+\+\) \{ var gv = adm \? adm\[g\] : min \+ span \* g \/ 4/);
});

summary();
